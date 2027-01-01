SET LOCAL search_path = civic,pg_catalog;
ALTER TABLE notebook ADD COLUMN suggestion text REFERENCES category, ADD COLUMN evaluated boolean DEFAULT false NOT NULL;

-- Rehearse delivery only for reports created by the local fixture runner.
-- No changes to routing, selected category or verified staff conclusions.
CREATE FUNCTION next_example() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,civic,pg_temp AS $$
DECLARE task job; label text;
BEGIN
  SELECT j.* INTO task FROM job j JOIN notebook n ON n.receipt=j.report_id
    WHERE j.kind='classify' AND j.status='pending' AND j.available_at<=now() AND n.expires>now()
    ORDER BY j.available_at LIMIT 1 FOR UPDATE OF j SKIP LOCKED;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT CASE f->>'sample' WHEN 'drain' THEN 'Blocked drains' WHEN 'road' THEN 'Potholes' END
    INTO label FROM notebook n CROSS JOIN LATERAL jsonb_array_elements(n.files) f
    WHERE n.receipt=task.report_id AND f->>'sample' IN ('road','drain') LIMIT 1;
  INSERT INTO prediction(job_id,model_version,suggested) VALUES(task.id,'fixture-only',label)
    ON CONFLICT(job_id) DO NOTHING;
  UPDATE notebook SET evaluated=true,suggestion=label WHERE receipt=task.report_id;
  UPDATE job SET status='done',attempts=attempts+1 WHERE id=task.id;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION next_example() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION next_example() TO fmc_jobs;

-- Limit the entire local vault independently of the per-citizen quota.
CREATE FUNCTION within_budget(incoming bigint) RETURNS boolean LANGUAGE sql SECURITY DEFINER
SET search_path=pg_catalog,civic,pg_temp AS $$
  SELECT coalesce(sum((f->>'size')::bigint),0)+incoming<=134217728
    FROM notebook n CROSS JOIN LATERAL jsonb_array_elements(n.files) f
$$;
REVOKE EXECUTE ON FUNCTION within_budget(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION within_budget(bigint) TO fmc_intake;
