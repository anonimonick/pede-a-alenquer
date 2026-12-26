DO $test$
DECLARE
  _admin uuid := 'e2c18853-5164-457e-865c-4b6a43057b7a';
  _owner uuid := 'e6d34696-8525-4d36-a04b-7250f8aaab9a';
  _customer uuid := '2b5a5a09-d95b-495a-9958-81451f2065fa';
  _rid uuid;
  _order public.orders;
BEGIN
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.restaurants(name,slug,is_active,is_open) VALUES ('Teste transacional avisos', 'teste-avisos-' || gen_random_uuid()::text, false, false) RETURNING id INTO _rid;
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE restaurant_id=_rid AND type='admin_restaurant_pending') THEN RAISE EXCEPTION 'Novo restaurante não notificou admin'; END IF;
    INSERT INTO public.restaurant_staff(restaurant_id,user_id,role) VALUES (_rid,_owner,'owner');
    PERFORM public.admin_restaurant_status(_rid,'approve',NULL);
    PERFORM public.admin_restaurant_status(_rid,'suspend','Teste transacional');
    PERFORM public.admin_restaurant_status(_rid,'reactivate',NULL);
    PERFORM public.admin_restaurant_status(_rid,'suspend','Novo evento transacional');
    IF (SELECT count(*) FROM public.notifications WHERE restaurant_id=_rid AND type='admin_restaurant_suspended') <> 2 THEN RAISE EXCEPTION 'Suspensões reais deduplicadas incorretamente'; END IF;
    PERFORM set_config('request.jwt.claim.sub', _owner::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE restaurant_id=_rid AND type='restaurant_approved') OR NOT EXISTS (SELECT 1 FROM public.notifications WHERE restaurant_id=_rid AND type='restaurant_reactivated') THEN RAISE EXCEPTION 'Responsável não recebeu avisos de estado'; END IF;
    PERFORM set_config('request.jwt.claim.sub', _customer::text, true);
    IF EXISTS (SELECT 1 FROM public.notifications WHERE restaurant_id=_rid) THEN RAISE EXCEPTION 'Cliente acessou avisos restritos'; END IF;
    _order := public.place_order_v3(gen_random_uuid(),'7cf3f48c-649d-4f2e-8c96-39fe620d2457',
      jsonb_build_array(jsonb_build_object('product_id',(SELECT id FROM public.products WHERE restaurant_id='7cf3f48c-649d-4f2e-8c96-39fe620d2457' AND is_available ORDER BY price DESC LIMIT 1),'quantity',2)),
      'pix','delivery',NULL,'{"street":"Rua teste","number":"1","district":"Centro","reference":"Praça"}'::jsonb,NULL,NULL,NULL,'Cliente de teste','93999990000');
    PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
    PERFORM public.admin_order_action(_order.id,'advance',NULL);
    PERFORM public.admin_order_action(_order.id,'advance',NULL);
    PERFORM public.admin_order_action(_order.id,'advance',NULL);
    PERFORM public.admin_order_action(_order.id,'advance',NULL);
    PERFORM public.admin_order_action(_order.id,'advance',NULL);
    PERFORM set_config('request.jwt.claim.sub', _customer::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id=_order.id AND type='order_out_for_delivery') OR NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id=_order.id AND type='order_delivered') THEN RAISE EXCEPTION 'Jornada de entrega não notificou cliente'; END IF;
    UPDATE public.notifications SET read_at=now() WHERE order_id=_order.id AND read_at IS NULL;
    IF EXISTS (SELECT 1 FROM public.notifications WHERE order_id=_order.id AND read_at IS NULL) THEN RAISE EXCEPTION 'Leitura bloqueada por regras novas'; END IF;
    PERFORM set_config('request.jwt.claim.sub', _admin::text, true);
    DELETE FROM public.restaurant_staff WHERE restaurant_id=_rid AND user_id=_owner;
    PERFORM set_config('request.jwt.claim.sub', _owner::text, true);
    IF EXISTS (SELECT 1 FROM public.notifications WHERE restaurant_id=_rid AND link LIKE '/painel%') THEN RAISE EXCEPTION 'Vínculo revogado ainda lê avisos restritos'; END IF;
    RAISE SQLSTATE 'ZX001' USING MESSAGE='Testes concluídos e revertidos';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: eventos administrativos, suspensões repetidas reais, retirada de vínculo, isolamento, saída e conclusão de entrega, leitura com RLS atual. Dados revertidos.';
  END;
END;
$test$;