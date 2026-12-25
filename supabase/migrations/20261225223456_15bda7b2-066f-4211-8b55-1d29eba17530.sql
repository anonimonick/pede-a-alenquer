DO $$
DECLARE _sql text;
BEGIN
  SELECT pg_get_functiondef('public.notify_order_event()'::regprocedure) INTO _sql;
  _sql := replace(_sql, '''/painel?tab=pedidos''', '''/painel?tab=pedidos&pedido='' || NEW.code || ''&restaurante='' || NEW.restaurant_id::text');
  _sql := replace(_sql, '''/admin?tab=pedidos''', '''/admin?tab=pedidos&pedido='' || NEW.code');
  _sql := replace(_sql, 'IF OLD.courier_id IS NOT NULL THEN', 'IF OLD.courier_id IS NOT NULL AND public.has_role(OLD.courier_id, ''courier'') THEN');
  _sql := replace(_sql, 'IF NEW.courier_id IS NOT NULL THEN', 'IF NEW.courier_id IS NOT NULL AND public.has_role(NEW.courier_id, ''courier'') THEN');
  _sql := replace(_sql, 'IF NEW.courier_id IS NOT NULL AND NEW.status', 'IF NEW.courier_id IS NOT NULL AND public.has_role(NEW.courier_id, ''courier'') AND NEW.status');
  _sql := replace(_sql, 'NEW.id::text || '':courier_removed:''', 'NEW.id::text || '':courier_removed:'' || NEW.updated_at::text || '':''');
  _sql := replace(_sql, 'NEW.id::text || '':courier_assigned:''', 'NEW.id::text || '':courier_assigned:'' || NEW.updated_at::text || '':''');
  _sql := replace(_sql, 'NEW.id::text || '':customer_courier:''', 'NEW.id::text || '':customer_courier:'' || NEW.updated_at::text || '':''');
  _sql := replace(_sql, '''O pedido #'' || NEW.code || '' foi atualizado: '' || NEW.status::text || ''.''', '_message');
  _sql := replace(_sql, '''Seu pedido foi cancelado.''', 'CASE WHEN public.is_restaurant_staff(_actor, NEW.restaurant_id) AND NOT public.has_role(_actor, ''admin'') THEN ''O restaurante recusou seu pedido.'' ELSE ''Seu pedido foi cancelado.'' END');
  EXECUTE _sql;
  SELECT pg_get_functiondef('public.notify_restaurant_event()'::regprocedure) INTO _sql;
  _sql := replace(_sql, 'NEW.id::text || '':active:''', 'NEW.id::text || '':active:'' || NEW.updated_at::text || '':''');
  _sql := replace(_sql, 'NEW.id::text || '':suspended''', 'NEW.id::text || '':suspended:'' || NEW.updated_at::text');
  _sql := replace(_sql, ' AND user_id IS DISTINCT FROM _actor', '');
  EXECUTE _sql;
END;
$$;