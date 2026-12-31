SET LOCAL search_path = civic, pg_catalog;
-- Transaction context is set only by a trusted server after authentication.
CREATE FUNCTION actor() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
  SELECT p.id FROM profile p JOIN person u ON u.id=p.person_id
  WHERE u.enabled AND p.id=nullif(current_setting('fmc.profile',true),'')::uuid
$$;
CREATE FUNCTION mine(rid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
  SELECT EXISTS(SELECT FROM report r JOIN profile p ON p.id=r.owner_id
    WHERE r.id=rid AND p.kind='personal' AND p.id=actor())
$$;
CREATE FUNCTION staff_access(tid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
  SELECT EXISTS(
    SELECT FROM timeline t JOIN division d ON d.id=t.division_id
    JOIN consent c ON c.report_id=t.report_id AND c.city=d.city AND c.purpose='staff'
    JOIN appointment a ON a.city=d.city
    JOIN profile staff ON staff.id=a.profile_id
    JOIN report r ON r.id=t.report_id JOIN profile citizen ON citizen.id=r.owner_id
    WHERE t.id=tid AND t.kind='staff' AND c.withdrawn_at IS NULL
      AND staff.id=actor() AND staff.kind='professional' AND staff.person_id<>citizen.person_id
      AND a.id=nullif(current_setting('fmc.appointment',true),'')::uuid
      AND NOT a.suspended AND a.starts<=statement_timestamp()
      AND (a.ends IS NULL OR a.ends>statement_timestamp())
      AND (a.duty='admin' OR (a.department=d.department AND
        (a.duty='oic' OR EXISTS(SELECT FROM assignment s WHERE s.timeline_id=t.id
           AND s.worker=a.id AND s.ended_at IS NULL)))))
$$;
CREATE FUNCTION readable(rid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
  SELECT mine(rid) OR EXISTS(SELECT FROM timeline WHERE report_id=rid AND staff_access(id))
$$;

-- Enable default deny even on tables with no runtime grants yet.
DO $$
DECLARE item text;
BEGIN
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname='civic' LOOP
    EXECUTE format('ALTER TABLE civic.%I ENABLE ROW LEVEL SECURITY',item);
  END LOOP;
END $$;
CREATE POLICY own_profile ON profile FOR SELECT TO fmc_app USING (id=actor());
CREATE POLICY own_appointments ON appointment FOR SELECT TO fmc_app USING (profile_id=actor());
CREATE POLICY categories ON category FOR SELECT TO fmc_app USING (true);
CREATE POLICY reports ON report FOR SELECT TO fmc_app USING (readable(id));
CREATE POLICY attachments ON media FOR SELECT TO fmc_app USING
  (screening='clear' AND (expires IS NULL OR expires>statement_timestamp()) AND readable(report_id));
CREATE POLICY choices ON consent FOR SELECT TO fmc_app USING (mine(report_id));
CREATE POLICY paths ON timeline FOR SELECT TO fmc_app USING (mine(report_id) OR staff_access(id));
CREATE POLICY history ON event FOR SELECT TO fmc_app USING
  (EXISTS(SELECT FROM timeline t WHERE t.id=timeline_id));
CREATE POLICY tasks ON assignment FOR SELECT TO fmc_app USING (staff_access(timeline_id));
CREATE POLICY queue ON job FOR SELECT TO fmc_jobs USING (status='pending');
GRANT SELECT ON profile,appointment,category,timeline,consent TO fmc_app;
GRANT SELECT(id,owner_id,selected,verified,pin,registered,created) ON report TO fmc_app;
GRANT SELECT(id,report_id,slot,screening,origin,expires) ON media TO fmc_app;
GRANT SELECT(timeline_id,version,action,recorded_at) ON event TO fmc_app;
GRANT SELECT(id,timeline_id,worker,officer,assigned_at,ended_at) ON assignment TO fmc_app;
GRANT SELECT(id,kind,available_at,attempts) ON job TO fmc_jobs;

CREATE FUNCTION destinations(rid uuid, candidate text) RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog,civic,pg_temp AS $$
  SELECT DISTINCT d.id FROM report r JOIN category cat ON cat.name=candidate
    JOIN division d ON d.department=cat.department
    JOIN area a ON a.division_id=d.id
  WHERE r.id=rid AND r.confirmed AND public.ST_Covers(a.boundary,r.pin)
$$;

-- Media writers must lock the draft before attaching, screening or deleting evidence.
CREATE FUNCTION guard_draft() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
BEGIN
  IF TG_OP='UPDATE' AND OLD.report_id<>NEW.report_id THEN RAISE EXCEPTION 'cannot move evidence'; END IF;
  PERFORM FROM report WHERE id=coalesce(NEW.report_id,OLD.report_id) AND registered IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'draft required'; END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER draft_only BEFORE INSERT OR UPDATE OR DELETE ON media
FOR EACH ROW EXECUTE FUNCTION guard_draft();

CREATE FUNCTION register_report(rid uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
DECLARE r report;
BEGIN
  IF NOT mine(rid) THEN RAISE EXCEPTION 'denied'; END IF;
  SELECT * INTO STRICT r FROM report WHERE id=rid FOR UPDATE;
  IF r.registered IS NOT NULL THEN RETURN rid; END IF;
  IF NOT r.confirmed OR EXISTS(SELECT FROM media WHERE report_id=rid AND
       (screening<>'clear' OR expires<=statement_timestamp()))
     OR NOT EXISTS(SELECT FROM media WHERE report_id=rid AND origin='firsthand') THEN
    RAISE EXCEPTION 'not eligible';
  END IF;
  UPDATE report SET registered=now() WHERE id=rid;
  INSERT INTO timeline(report_id,kind) VALUES(rid,'simulation');
  INSERT INTO job(report_id,kind,dedupe) VALUES(rid,'classify','classify:'||rid);
  RETURN rid;
END $$;

CREATE FUNCTION request_review(rid uuid, target uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
DECLARE r report; options uuid[]; tid uuid;
BEGIN
  IF NOT mine(rid) THEN RAISE EXCEPTION 'denied'; END IF;
  SELECT * INTO STRICT r FROM report WHERE id=rid AND registered IS NOT NULL FOR UPDATE;
  SELECT array_agg(id) INTO options FROM destinations(rid,r.selected) AS x(id);
  IF options IS DISTINCT FROM ARRAY[target] THEN RAISE EXCEPTION 'review routing required'; END IF;
  INSERT INTO consent(report_id,purpose,city) SELECT rid,'staff',city FROM division WHERE id=target;
  INSERT INTO timeline(report_id,kind,division_id) VALUES(rid,'staff',target) RETURNING id INTO tid;
  RETURN tid;
END $$;

-- Exercise independent progress with a bounded simulation. No staff mutation grants
-- until authentication and action-specific step-up verification exist.
CREATE FUNCTION step_demo(tid uuid, expected int) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog,civic,pg_temp AS $$
DECLARE t timeline; next_state text;
BEGIN
  SELECT * INTO t FROM timeline WHERE id=tid AND kind='simulation' AND mine(report_id) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'denied'; END IF;
  IF expected IS DISTINCT FROM t.version THEN RAISE EXCEPTION 'stale version'; END IF;
  next_state := (ARRAY['inspection','repair','verification','ended'])[t.version+1];
  IF next_state IS NULL THEN RAISE EXCEPTION 'ended'; END IF;
  UPDATE timeline SET state=next_state,version=version+1 WHERE id=tid;
  INSERT INTO event(timeline_id,version,actor,action) VALUES(tid,t.version+1,actor(),next_state);
  RETURN t.version+1;
END $$;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA civic FROM PUBLIC;
GRANT EXECUTE ON FUNCTION actor(),mine(uuid),staff_access(uuid),readable(uuid),
  register_report(uuid),request_review(uuid,uuid),step_demo(uuid,integer) TO fmc_app;
