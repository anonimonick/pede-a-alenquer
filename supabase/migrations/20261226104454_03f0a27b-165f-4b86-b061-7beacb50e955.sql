DO $$ DECLARE _sql text; BEGIN
SELECT pg_get_functiondef('public.notify_restaurant_event()'::regprocedure) INTO _sql;
_sql := replace(_sql, 'NEW.updated_at::text', 'clock_timestamp()::text'); EXECUTE _sql;
SELECT pg_get_functiondef('public.notify_order_event()'::regprocedure) INTO _sql;
_sql := replace(_sql, 'NEW.updated_at::text', 'clock_timestamp()::text'); EXECUTE _sql;
END $$;