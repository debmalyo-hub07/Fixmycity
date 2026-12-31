-- The authentication service has its own login. Never grant credentials to fmc_app.
CREATE SCHEMA authn;
REVOKE ALL ON SCHEMA authn FROM PUBLIC;
GRANT USAGE ON SCHEMA authn TO fmc_auth;
SET LOCAL search_path = authn,pg_catalog;

-- Better Auth core models, mapped through the PostgreSQL adapter.
CREATE TABLE "user" (
  id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false, image text,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_email ON "user"(lower(email));
CREATE TABLE account (
  id text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user" ON DELETE CASCADE,
  "accessToken" text, "refreshToken" text, "idToken" text,
  "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz,
  scope text, password text,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE("providerId","accountId"), UNIQUE("userId","providerId")
);
CREATE TABLE session (
  id text PRIMARY KEY, token text NOT NULL UNIQUE, "expiresAt" timestamptz NOT NULL,
  "ipAddress" text, "userAgent" text, "userId" text NOT NULL REFERENCES "user" ON DELETE CASCADE,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_sessions ON session("userId");
CREATE TABLE verification (
  id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
);
CREATE INDEX verification_lookup ON verification(identifier);

CREATE TABLE member (
  uid text PRIMARY KEY REFERENCES "user",
  person uuid UNIQUE NOT NULL REFERENCES civic.person,
  phone text NOT NULL, address text NOT NULL, backup text, recovery text NOT NULL,
  factor text, last_step bigint, is_owner boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX first_owner ON member(is_owner) WHERE is_owner;
CREATE TABLE portal_session (
  id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  ticket text PRIMARY KEY, uid text NOT NULL REFERENCES member,
  profile uuid NOT NULL REFERENCES civic.profile,
  appointment uuid REFERENCES civic.appointment,
  portal text NOT NULL CHECK(portal IN ('citizen','admin','oic','worker')),
  created timestamptz NOT NULL DEFAULT now(), active timestamptz NOT NULL DEFAULT now(),
  rotated timestamptz NOT NULL DEFAULT now(), expires timestamptz NOT NULL,
  CHECK ((portal='citizen')=(appointment IS NULL))
);
CREATE INDEX active_sessions ON portal_session(uid);
CREATE TABLE challenge (
  subject text PRIMARY KEY, proof text NOT NULL, expires timestamptz NOT NULL,
  sent timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0
);
CREATE TABLE throttle (
  bucket text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
);
CREATE TABLE invitation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), digest text NOT NULL UNIQUE,
  issuer text NOT NULL REFERENCES member, email text NOT NULL,
  duty text NOT NULL CHECK(duty IN ('admin','oic','worker')),
  city uuid NOT NULL REFERENCES civic.municipality, department text,
  supervisor uuid REFERENCES civic.appointment,
  designation text NOT NULL, area text NOT NULL,
  applicant text REFERENCES member, approver text REFERENCES member,
  state text NOT NULL DEFAULT 'invited' CHECK(state IN ('invited','applied','approved','active','revoked')),
  expires timestamptz NOT NULL,
  CHECK ((duty='worker')=(supervisor IS NOT NULL)),
  CHECK ((duty='admin')=(department IS NULL)),
  FOREIGN KEY(city,department) REFERENCES civic.division(city,department)
);
CREATE TABLE passkey (
  id text PRIMARY KEY, uid text NOT NULL REFERENCES member, public_key bytea NOT NULL,
  counter bigint NOT NULL, created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE ceremony (
  digest text PRIMARY KEY, uid text REFERENCES member, purpose text NOT NULL,
  payload jsonb NOT NULL, expires timestamptz NOT NULL DEFAULT now()+interval '5 minutes'
);
CREATE TABLE security_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor text NOT NULL, action text NOT NULL, target text NOT NULL,
  occurred timestamptz NOT NULL DEFAULT clock_timestamp()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA authn TO fmc_auth;
REVOKE UPDATE, DELETE ON security_log FROM fmc_auth;
GRANT USAGE ON SCHEMA civic TO fmc_auth;
GRANT SELECT ON civic.person,civic.profile,civic.appointment,civic.municipality,civic.division TO fmc_auth;
GRANT INSERT ON civic.person,civic.profile,civic.appointment TO fmc_auth;
-- Trusted server identity service only. No access to civic reports or evidence.
CREATE POLICY authn_read_person ON civic.person FOR SELECT TO fmc_auth USING (true);
CREATE POLICY authn_read_profile ON civic.profile FOR SELECT TO fmc_auth USING (true);
CREATE POLICY authn_read_appointment ON civic.appointment FOR SELECT TO fmc_auth USING (true);
CREATE POLICY authn_person ON civic.person FOR INSERT TO fmc_auth WITH CHECK (enabled);
CREATE POLICY authn_profile ON civic.profile FOR INSERT TO fmc_auth WITH CHECK (true);
CREATE POLICY authn_appointment ON civic.appointment FOR INSERT TO fmc_auth
  WITH CHECK (EXISTS (SELECT FROM civic.profile p WHERE p.id=profile_id AND p.kind='professional'));
