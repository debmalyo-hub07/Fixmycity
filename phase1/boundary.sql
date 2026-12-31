-- No application schema or municipal data. Only for the disposable CI instance.
BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
DO $$
DECLARE hits integer[];
BEGIN
  WITH areas AS (
    SELECT ST_MakeEnvelope(x,0,x+1,1,4326) AS shape FROM generate_series(0,1) x
  ), pins(n,x,y) AS (
    VALUES (1,0.5,0.5),(2,1,0.5),(3,1.5,0.5),(4,4,2)
  )
  SELECT array_agg(matches ORDER BY n) INTO hits FROM (
    SELECT n,count(*) FILTER (WHERE ST_Covers(shape,ST_SetSRID(ST_MakePoint(x,y),4326)))::int AS matches
    FROM pins CROSS JOIN areas GROUP BY n
  ) counts;
  IF hits IS DISTINCT FROM ARRAY[1,2,1,0] THEN RAISE EXCEPTION 'Unexpected matches %',hits; END IF;
END $$;
ROLLBACK;
