-- Private rehearsal workspace. The runtime may only work on a signed-in citizen's rows.
SET LOCAL search_path = civic,pg_catalog;
GRANT USAGE ON SCHEMA civic TO fmc_intake;
GRANT EXECUTE ON FUNCTION actor() TO fmc_intake;
CREATE TABLE notebook (
  id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES profile,
  version integer NOT NULL DEFAULT 0, fields jsonb NOT NULL DEFAULT '{}',
  files jsonb NOT NULL DEFAULT '[]', receipt uuid UNIQUE REFERENCES report,
  expires timestamptz NOT NULL DEFAULT now()+interval '7 days',
  edited timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notebooks ON notebook(owner_id,edited DESC);
ALTER TABLE notebook ENABLE ROW LEVEL SECURITY;
CREATE POLICY notebooks ON notebook TO fmc_intake USING (owner_id=actor())
  WITH CHECK (owner_id=actor());
GRANT SELECT,INSERT(id,owner_id),UPDATE(version,fields,files,expires,edited),DELETE ON notebook TO fmc_intake;

-- One decision per upload batch. Never store flagged images or EXIF in this record.
CREATE TABLE incident (
  id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES profile,
  logged timestamptz DEFAULT now() NOT NULL, appeal text,
  escalation boolean DEFAULT false NOT NULL, reversed boolean DEFAULT false NOT NULL
);
CREATE INDEX incident_ages ON incident(owner_id,logged DESC);
ALTER TABLE incident ENABLE ROW LEVEL SECURITY;
CREATE POLICY incidents ON incident TO fmc_intake USING(owner_id=actor()) WITH CHECK(owner_id=actor());
GRANT SELECT,INSERT(id,owner_id,escalation),UPDATE(appeal) ON incident TO fmc_intake;
CREATE POLICY intake_category ON category FOR SELECT TO fmc_intake USING(true);
GRANT SELECT ON category TO fmc_intake;

CREATE FUNCTION publish_draft(key_id uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
DECLARE draft notebook; f jsonb; item jsonb; target uuid[]; rid uuid; i integer:=0; slot_no integer;
BEGIN
  SELECT * INTO STRICT draft FROM notebook WHERE id=key_id AND owner_id=actor()
    AND expires>now() FOR UPDATE;
  IF draft.receipt IS NOT NULL THEN RETURN draft.receipt; END IF;
  f:=draft.fields;
  IF (f->>'confirmed') IS DISTINCT FROM 'true' OR jsonb_typeof(f->'pin') IS DISTINCT FROM 'array'
     OR NOT EXISTS(SELECT FROM profile WHERE id=actor() AND kind='personal')
     OR NOT EXISTS(SELECT FROM jsonb_array_elements(draft.files) a WHERE a->>'origin'='firsthand')
     OR (coalesce(trim(f->>'description'),'')='' AND NOT EXISTS(
       SELECT FROM jsonb_array_elements(draft.files) a WHERE a->>'origin'='voice')) THEN
    RAISE EXCEPTION 'incomplete draft';
  END IF;
  INSERT INTO report(owner_id,request_id,selected,pin,confirmed)
  VALUES(actor(),key_id,f->>'category',public.ST_SetSRID(public.ST_MakePoint(
    (f->'pin'->>0)::float8,(f->'pin'->>1)::float8),4326),true) RETURNING id INTO rid;
  FOR item IN SELECT * FROM jsonb_array_elements(draft.files) LOOP
    IF item->>'state' IS DISTINCT FROM 'clear' OR item->>'ref' IS NULL THEN RAISE EXCEPTION 'unsafe'; END IF;
    IF item->>'origin'='voice' THEN slot_no:=4;
    ELSE i:=i+1; slot_no:=i; END IF;
    INSERT INTO media(id,report_id,slot,origin,screening,object_ref,expires)
      VALUES((item->>'id')::uuid,rid,slot_no,item->>'origin','clear',(item->>'ref')::uuid,now()+interval '90 days');
  END LOOP;
  PERFORM register_report(rid);
  IF f->>'staff'='true' THEN
    SELECT array_agg(x) INTO target FROM destinations(rid,f->>'category') AS choice(x);
    IF cardinality(target) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'review routing required'; END IF;
    PERFORM request_review(rid,target[1]);
  END IF;
  UPDATE notebook SET receipt=rid,expires=now()+interval '90 days' WHERE id=key_id;
  RETURN rid;
END $$;
REVOKE EXECUTE ON FUNCTION publish_draft(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION publish_draft(uuid) TO fmc_intake;
