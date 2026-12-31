-- Applied as the migration owner. Runtime roles never own these relations.
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;
CREATE SCHEMA civic;
SET LOCAL search_path = civic, public, pg_catalog;
REVOKE ALL ON SCHEMA civic FROM PUBLIC;
GRANT USAGE ON SCHEMA civic TO fmc_app, fmc_jobs;

CREATE TABLE person (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES person,
  kind text NOT NULL CHECK (kind IN ('personal','professional')),
  UNIQUE (person_id,kind)
);
CREATE TABLE municipality (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL
);
CREATE TABLE department (name text PRIMARY KEY);
CREATE TABLE category (
  name text PRIMARY KEY,
  department text NOT NULL REFERENCES department
);
INSERT INTO department VALUES ('Roads and Infrastructure'),('Electrical'),('Sanitation'),
  ('Drainage'),('Water Supply'),('Environment'),('Public Infrastructure'),('General');
INSERT INTO category VALUES
  ('Potholes','Roads and Infrastructure'),('Damaged roads','Roads and Infrastructure'),
  ('Broken footpaths','Roads and Infrastructure'),('Broken streetlights','Electrical'),
  ('Exposed wiring','Electrical'),('Garbage accumulation','Sanitation'),
  ('Overflowing dustbins','Sanitation'),('Blocked drains','Drainage'),
  ('Waterlogging','Drainage'),('Open manholes','Drainage'),
  ('Pipeline leakage','Water Supply'),('Water wastage','Water Supply'),
  ('Fallen trees','Environment'),('Illegal dumping','Environment'),
  ('Damaged public property','Public Infrastructure'),('Broken signage','Public Infrastructure'),
  ('Other civic issues','General');

CREATE TABLE division (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city uuid NOT NULL REFERENCES municipality,
  department text NOT NULL REFERENCES department,
  UNIQUE(city,department)
);
CREATE TABLE area (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  division_id uuid NOT NULL REFERENCES division,
  boundary geometry(MultiPolygon,4326) NOT NULL,
  CHECK (ST_IsValid(boundary) AND NOT ST_IsEmpty(boundary) AND
    ST_CoveredBy(boundary,ST_MakeEnvelope(-180,-90,180,90,4326)))
);
CREATE INDEX area_gist ON area USING gist(boundary);
CREATE TABLE appointment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profile,
  city uuid NOT NULL REFERENCES municipality,
  department text,
  duty text NOT NULL CHECK (duty IN ('admin','oic','worker')),
  starts timestamptz NOT NULL DEFAULT now(),
  ends timestamptz,
  suspended boolean NOT NULL DEFAULT false,
  CHECK ((duty='admin') = (department IS NULL)),
  CHECK (ends IS NULL OR ends>starts),
  FOREIGN KEY(city,department) REFERENCES division(city,department)
);
CREATE INDEX appointments_profile ON appointment(profile_id);

CREATE TABLE report (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES profile,
  request_id uuid NOT NULL,
  selected text NOT NULL REFERENCES category,
  verified text REFERENCES category,
  pin geometry(Point,4326),
  confirmed boolean NOT NULL DEFAULT false,
  registered timestamptz,
  created timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT confirmed OR pin IS NOT NULL),
  CHECK (pin IS NULL OR (NOT ST_IsEmpty(pin) AND
    ST_X(pin) BETWEEN -180 AND 180 AND ST_Y(pin) BETWEEN -90 AND 90)),
  UNIQUE(owner_id,request_id)
);
CREATE INDEX report_gist ON report USING gist(pin);
CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES report,
  slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 4),
  origin text NOT NULL CHECK (origin IN ('firsthand','supporting','voice')),
  screening text NOT NULL DEFAULT 'pending' CHECK (screening IN ('pending','clear','blocked')),
  object_ref uuid UNIQUE,
  expires timestamptz,
  UNIQUE(report_id,slot),
  CHECK ((slot=4)=(origin='voice')),
  CHECK ((screening='blocked')=(object_ref IS NULL))
);
CREATE TABLE consent (
  report_id uuid NOT NULL REFERENCES report,
  purpose text NOT NULL CHECK (purpose IN ('staff','training')),
  city uuid REFERENCES municipality,
  granted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  CHECK ((purpose='staff')=(city IS NOT NULL)),
  CHECK (withdrawn_at IS NULL OR withdrawn_at>=granted_at),
  PRIMARY KEY(report_id,purpose)
);
CREATE TABLE timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES report,
  kind text NOT NULL CHECK (kind IN ('simulation','staff')),
  division_id uuid REFERENCES division,
  version integer NOT NULL DEFAULT 0 CHECK (version>=0),
  state text NOT NULL DEFAULT 'opened',
  CHECK ((kind='staff')=(division_id IS NOT NULL)),
  UNIQUE(report_id,kind)
);
CREATE INDEX staff_queue ON timeline(division_id,state);
CREATE TABLE assignment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timeline_id uuid NOT NULL REFERENCES timeline,
  worker uuid NOT NULL REFERENCES appointment,
  officer uuid NOT NULL REFERENCES appointment,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz CHECK (ended_at>=assigned_at)
);
CREATE UNIQUE INDEX active_worker ON assignment(timeline_id,worker) WHERE ended_at IS NULL;
CREATE INDEX workers_tasks ON assignment(worker) WHERE ended_at IS NULL;

CREATE TABLE event (
  timeline_id uuid NOT NULL REFERENCES timeline,
  version integer NOT NULL CHECK (version>0),
  actor uuid NOT NULL REFERENCES profile,
  action text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(timeline_id,version)
);
CREATE TABLE job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES report,
  kind text NOT NULL CHECK(kind IN ('classify','notify')),
  dedupe text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','done','failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
  available_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ready_jobs ON job(available_at) WHERE status='pending';
CREATE TABLE prediction (
  job_id uuid PRIMARY KEY REFERENCES job,
  model_version text NOT NULL,
  suggested text REFERENCES category,
  confidence double precision CHECK (confidence BETWEEN 0 AND 1),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE FUNCTION immutable_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'append only';
END $$;
CREATE TRIGGER protect_history BEFORE UPDATE OR DELETE OR TRUNCATE ON event
FOR EACH STATEMENT EXECUTE FUNCTION immutable_event();
