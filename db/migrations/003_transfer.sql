SET LOCAL search_path = civic, pg_catalog;
-- Internal operation only. The runtime gets no grant until the staff verification phase.
CREATE FUNCTION transfer_case(tid uuid, expected int, target uuid, new_category text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog,civic,pg_temp AS $$
DECLARE t timeline; r report; options uuid[];
BEGIN
  SELECT * INTO t FROM timeline WHERE id=tid AND kind='staff' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'denied'; END IF;
  SELECT * INTO STRICT r FROM report WHERE id=t.report_id FOR UPDATE;
  PERFORM FROM consent WHERE report_id=r.id AND purpose='staff' FOR UPDATE;
  PERFORM FROM appointment WHERE id=nullif(current_setting('fmc.appointment',true),'')::uuid
    AND duty='oic' FOR UPDATE;
  IF NOT FOUND OR NOT staff_access(tid) THEN RAISE EXCEPTION 'denied'; END IF;
  IF expected IS DISTINCT FROM t.version OR t.state<>'opened' THEN RAISE EXCEPTION 'stale version'; END IF;
  SELECT array_agg(id) INTO options FROM destinations(r.id,new_category) AS x(id);
  IF target=t.division_id OR options IS DISTINCT FROM ARRAY[target] OR NOT EXISTS (
    SELECT FROM division old_div JOIN division new_div ON new_div.city=old_div.city
    WHERE old_div.id=t.division_id AND new_div.id=target
  ) THEN RAISE EXCEPTION 'invalid destination'; END IF;
  UPDATE assignment SET ended_at=clock_timestamp() WHERE timeline_id=tid AND ended_at IS NULL;
  UPDATE report SET verified=new_category WHERE id=r.id;
  UPDATE timeline SET division_id=target,version=version+1 WHERE id=tid;
  INSERT INTO event(timeline_id,version,actor,action) VALUES(tid,t.version+1,actor(),'transfer');
  INSERT INTO job(report_id,kind,dedupe) VALUES(r.id,'notify','transfer:'||tid||':'||(t.version+1));
END $$;
REVOKE EXECUTE ON FUNCTION transfer_case(uuid,integer,uuid,text) FROM PUBLIC;
