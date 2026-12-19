CREATE OR REPLACE FUNCTION public.ops_import_sags_schedule(p_date date, p_revision smallint, p_filename text, p_sheet text, p_hash text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 r record; oldrow public.ops_flights%ROWTYPE;
 newids uuid[] := ARRAY[]::uuid[];
 n_arr integer; n_dep integer; nrows integer; n_reg integer; n_route integer; n_unmatched integer;
 v_l1 boolean; v_l2 boolean; v_current_hash text;
 v_date text; v_stands integer;
BEGIN
 IF NOT ops_internal.has_report(array['report']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 IF (SELECT ops_internal.my_unit()) IS DISTINCT FROM 'ADMIN'
    AND (SELECT ops_internal.my_unit()) IS DISTINCT FROM 'DH'
 THEN RAISE EXCEPTION 'NOT_AUTHORIZED' USING errcode='42501'; END IF;
 IF p_date IS NULL OR p_revision NOT IN (1,2) OR p_revision IS NULL
 THEN RAISE EXCEPTION 'INVALID_DATE_OR_REVISION'; END IF;
 IF length(trim(coalesce(p_filename,''))) NOT BETWEEN 5 AND 220
    OR length(trim(coalesce(p_sheet,''))) NOT BETWEEN 1 AND 80
    OR p_hash IS NULL OR p_hash !~ '^[a-f0-9]{64}$'
 THEN RAISE EXCEPTION 'INVALID_FILE_METADATA'; END IF;
 IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object'
    OR jsonb_typeof(p_payload->'flights') IS DISTINCT FROM 'array'
 THEN RAISE EXCEPTION 'INVALID_FLIGHTS_PAYLOAD'; END IF;
 SELECT count(*),count(arrival),count(departure),
  count(*) FILTER (WHERE match_method='REG'),
  count(*) FILTER (WHERE match_method='ROUTE_UNIQUE'),
  count(*) FILTER (WHERE arrival IS NULL OR departure IS NULL),
  count(*) FILTER (WHERE bay IS NOT NULL)
 INTO nrows,n_arr,n_dep,n_reg,n_route,n_unmatched,v_stands
 FROM jsonb_to_recordset(p_payload->'flights') AS f(
 arrival text,departure text,sta_min integer,std_min integer,bay integer,
 match_method text);
 IF nrows=0 OR nrows>350 OR n_arr=0 OR n_dep=0 THEN
    RAISE EXCEPTION 'INVALID_FLIGHT_COUNTS'; END IF;
 IF n_arr IS DISTINCT FROM (p_payload->>'arrival_count')::integer
    OR n_dep IS DISTINCT FROM (p_payload->>'departure_count')::integer
 THEN RAISE EXCEPTION 'COUNT_MISMATCH'; END IF;
 IF (p_payload->>'service_date')::date IS DISTINCT FROM p_date
 THEN RAISE EXCEPTION 'DATE_MISMATCH'; END IF;
 IF p_revision=1 AND v_stands>0 THEN
   RAISE EXCEPTION 'FIRST_FORECAST_CANNOT_HAVE_STANDS'; END IF;
 IF p_revision=2 AND v_stands=0 THEN
   RAISE EXCEPTION 'SECOND_FORECAST_NEEDS_STANDS'; END IF;
 IF EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(
    arrival text,departure text,sta_min integer,std_min integer,bay integer,
    match_method text
  )
  WHERE (nullif(trim(f.arrival),'') IS NULL AND nullif(trim(f.departure),'') IS NULL)
    OR (f.arrival IS NOT NULL AND (f.arrival !~ '^[A-Z0-9]{2,20}$' OR f.sta_min IS NULL))
    OR (f.departure IS NOT NULL AND (f.departure !~ '^[A-Z0-9]{2,20}$' OR f.std_min IS NULL))
    OR f.sta_min NOT BETWEEN 0 AND 2880
    OR f.std_min NOT BETWEEN 0 AND 2880
    OR f.bay NOT BETWEEN 1 AND 99
    OR f.match_method IS NULL
    OR f.match_method NOT IN ('REG','ROUTE_UNIQUE','ARRIVAL_ONLY','DEPARTURE_ONLY')
    OR (f.arrival IS NOT NULL AND f.departure IS NOT NULL AND f.std_min <= f.sta_min)
 ) THEN RAISE EXCEPTION 'INVALID_FLIGHT_ROW'; END IF;
 IF EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(arrival text,departure text)
  GROUP BY arrival HAVING arrival IS NOT NULL AND count(*)>1
 ) OR EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(arrival text,departure text)
  GROUP BY departure HAVING departure IS NOT NULL AND count(*)>1
 ) THEN RAISE EXCEPTION 'DUPLICATE_FLIGHT'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
 IF EXISTS (SELECT 1 FROM public.ops_schedule_uploads
   WHERE service_date=p_date AND revision=p_revision AND source_hash=p_hash) THEN
   IF NOT EXISTS (SELECT 1 FROM public.ops_forecast_snapshots s WHERE s.service_date=p_date AND s.revision=p_revision AND s.payload=p_payload) THEN
     RAISE EXCEPTION 'HISTORICAL_FILE_NOT_CURRENT';
   END IF;
   RETURN jsonb_build_object('status','ALREADY_IMPORTED','arrival_count',n_arr,'departure_count',n_dep);
 END IF;
 IF p_revision=2 AND NOT EXISTS (
      SELECT 1 FROM public.ops_forecast_snapshots WHERE service_date=p_date AND revision=1
    ) THEN RAISE EXCEPTION 'SECOND_FORECAST_NEEDS_FIRST_FORECAST'; END IF;
    SELECT EXISTS(SELECT 1 FROM public.ops_forecast_snapshots WHERE service_date=p_date AND revision=2) INTO v_l2;
 IF p_revision=1 AND v_l2 THEN
   IF p_sheet <> 'LB_CONFIRM_BASELINE' THEN RAISE EXCEPTION 'CANNOT_REVERT_AFTER_SECOND_FORECAST'; END IF;
   -- Explicit comparison-only correction. Keep approved L2, flights and totals intact.
   INSERT INTO public.ops_schedule_uploads(service_date,revision,source_filename,source_sheet,source_hash,arrival_count,departure_count,matched_by_reg,matched_by_route,unmatched_count,issues,payload,created_by)
   VALUES(p_date,1,p_filename,'LB',p_hash,n_arr,n_dep,n_reg,n_route,n_unmatched,coalesce(p_payload->'issues','[]'::jsonb),p_payload,auth.uid());
   UPDATE public.ops_forecast_snapshots SET source_filename=p_filename,source_kind='EXCEL',has_stands=false,payload=p_payload,created_by=auth.uid(),created_at=now() WHERE service_date=p_date AND revision=1;
   IF NOT FOUND THEN RAISE EXCEPTION 'SECOND_FORECAST_NEEDS_FIRST_FORECAST'; END IF;
   RETURN jsonb_build_object('status','BASELINE_UPDATED');
 END IF;
 -- UPSERT by exact operational flight pair. A missing source value never erases a previous confirmed value.
 FOR r IN
  SELECT * FROM jsonb_to_recordset(p_payload->'flights') AS f(
   arrival text,departure text,sta_min integer,std_min integer,bay integer,
   airline text,aircraft_type text,aircraft_reg text,international boolean,
   arrival_route text,departure_route text,arrival_pax integer,departure_pax integer,
   match_method text)
 LOOP
   SELECT * INTO oldrow FROM public.ops_flights
    WHERE service_date=p_date AND arrival IS NOT DISTINCT FROM r.arrival
      AND departure IS NOT DISTINCT FROM r.departure
    ORDER BY updated_at DESC LIMIT 1;
   IF oldrow.id IS NOT NULL THEN
    UPDATE public.ops_flights SET
     sta_min=coalesce(r.sta_min,sta_min),
     std_min=coalesce(r.std_min,std_min),
     bay=coalesce(r.bay,bay),
     airline=coalesce(nullif(r.airline,''),airline),
     aircraft_type=coalesce(nullif(r.aircraft_type,''),aircraft_type),
     aircraft_reg=coalesce(nullif(r.aircraft_reg,''),aircraft_reg),
     arrival_route=coalesce(nullif(r.arrival_route,''),arrival_route),
     departure_route=coalesce(nullif(r.departure_route,''),departure_route),
     arrival_pax=coalesce(r.arrival_pax,arrival_pax),
     departure_pax=coalesce(r.departure_pax,departure_pax),
     international=coalesce(r.international,international),
     match_method=r.match_method,
     status=CASE WHEN r.match_method IN ('REG') THEN 'CHECKED' ELSE 'DRAFT' END,
     source_note='EXCEL SAGS '||p_filename||' - L' ||p_revision::text||' ('||r.match_method||')',
     updated_by=auth.uid(),updated_at=now()
    WHERE id=oldrow.id;
    newids:=array_append(newids,oldrow.id);
   ELSE
    INSERT INTO public.ops_flights(service_date,arrival,departure,sta_min,std_min,bay,
      airline,aircraft_type,aircraft_reg,arrival_route,departure_route,arrival_pax,departure_pax,
      international,match_method,cargo_status,status,source_note,updated_by)
    VALUES(p_date,r.arrival,r.departure,r.sta_min,r.std_min,r.bay,
      nullif(r.airline,''),nullif(r.aircraft_type,''),nullif(r.aircraft_reg,''),
      nullif(r.arrival_route,''),nullif(r.departure_route,''),r.arrival_pax,r.departure_pax,
      r.international,r.match_method,'UNKNOWN',
      CASE WHEN r.match_method='REG' THEN 'CHECKED' ELSE 'DRAFT' END,
      'EXCEL SAGS '||p_filename||' - L'||p_revision::text||' ('||r.match_method||')',
      auth.uid()) RETURNING id INTO oldrow.id;
    newids:=array_append(newids,oldrow.id);
   END IF;
 END LOOP;
 -- Retain full before/after payloads in immutable upload log before superseding the current schedule.
 INSERT INTO public.ops_schedule_uploads(service_date,revision,source_filename,source_sheet,
   source_hash,arrival_count,departure_count,matched_by_reg,matched_by_route,
   unmatched_count,issues,payload,created_by)
 VALUES(p_date,p_revision,p_filename,p_sheet,p_hash,n_arr,n_dep,n_reg,n_route,n_unmatched,
   coalesce(p_payload->'issues','[]'::jsonb),p_payload,auth.uid());
 -- Delete schedule rows absent from this verified Excel version, only after all new records are inserted.
 DELETE FROM public.ops_flights WHERE service_date=p_date AND id<>ALL(newids);
 -- Active snapshot follows the latest import. The upload log retains each source.
 INSERT INTO public.ops_forecast_snapshots(service_date,revision,source_filename,source_kind,
   has_stands,payload,created_by)
 VALUES(p_date,p_revision,p_filename,'EXCEL',p_revision=2,p_payload,auth.uid())
 ON CONFLICT (service_date,revision) DO UPDATE SET
      source_filename=excluded.source_filename,
      source_kind=excluded.source_kind,
      has_stands=excluded.has_stands,
      payload=excluded.payload,
      created_by=excluded.created_by,
      created_at=now();
 INSERT INTO public.ops_daily_totals(service_date,arrival_count,departure_count,domestic_count,
   international_count,domestic_arrivals,domestic_departures,international_arrivals,international_departures,
   source_label,verified,updated_by,updated_at)
 VALUES(p_date,n_arr,n_dep,
   NULLIF(p_payload->>'domestic_count','')::integer,
   NULLIF(p_payload->>'international_count','')::integer,
   NULLIF(p_payload->>'domestic_arrivals','')::integer,
   NULLIF(p_payload->>'domestic_departures','')::integer,
   NULLIF(p_payload->>'international_arrivals','')::integer,
   NULLIF(p_payload->>'international_departures','')::integer,
   'Excel SAGS '||p_filename||' (Lần '||p_revision::text||')',false,auth.uid(),now())
 ON CONFLICT (service_date) DO UPDATE SET
  arrival_count=excluded.arrival_count,
  departure_count=excluded.departure_count,
  domestic_count=excluded.domestic_count,
  international_count=excluded.international_count,
  domestic_arrivals=excluded.domestic_arrivals,
  domestic_departures=excluded.domestic_departures,
  international_arrivals=excluded.international_arrivals,
  international_departures=excluded.international_departures,
  source_label=excluded.source_label,verified=false,
  updated_by=excluded.updated_by,updated_at=now();
 RETURN jsonb_build_object('status','IMPORTED','arrival_count',n_arr,
  'departure_count',n_dep,'records',nrows,'paired_by_reg',n_reg,
  'paired_by_route',n_route,'unpaired',n_unmatched,'revision',p_revision);
END;
$function$
;