-- Integration assertions use existing authorized accounts and real order RPCs.
-- All test writes roll back together; no existing order or restaurant is modified.
DO $test$
#variable_conflict use_variable
DECLARE
  customer_id uuid := '2b5a5a09-d95b-495a-9958-81451f2065fa';
  owner_id uuid := 'e6d34696-8525-4d36-a04b-7250f8aaab9a';
  other_owner_id uuid := '1a57c670-dee8-4ef1-95c3-e8e228171830';
  admin_id uuid := 'e2c18853-5164-457e-865c-4b6a43057b7a';
  restaurant_id uuid := '7cf3f48c-649d-4f2e-8c96-39fe620d2457';
  product_id uuid;
  request_id uuid := gen_random_uuid();
  placed public.orders;
  repeated public.orders;
  rejected public.orders;
  notice_id uuid;
  count_before integer;
  count_after integer;
BEGIN
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = customer_id) OR
       NOT public.is_restaurant_staff(owner_id, restaurant_id) OR NOT public.has_role(admin_id, 'admin') THEN
      RAISE EXCEPTION 'Contas autorizadas de teste ausentes';
    END IF;
    SELECT id INTO product_id FROM public.products WHERE products.restaurant_id = restaurant_id AND is_available ORDER BY price DESC LIMIT 1;
    IF product_id IS NULL THEN RAISE EXCEPTION 'Produto de teste indisponível'; END IF;

    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    placed := public.place_order_v3(request_id, restaurant_id, jsonb_build_array(jsonb_build_object('product_id',product_id,'quantity',2,'extras','[]'::jsonb)),
      'pix','pickup',NULL,'{}'::jsonb,NULL,'Teste transacional de notificações',NULL,'Cliente de teste','93999990000');
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id = customer_id AND order_id = placed.id AND type = 'order_received') THEN
      RAISE EXCEPTION 'Cliente não recebeu o pedido'; END IF;
    SELECT count(*) INTO count_before FROM public.notifications WHERE order_id = placed.id;
    repeated := public.place_order_v3(request_id, restaurant_id, jsonb_build_array(jsonb_build_object('product_id',product_id,'quantity',2)),
      'pix','pickup',NULL,'{}'::jsonb,NULL,NULL,NULL,'Cliente de teste','93999990000');
    SELECT count(*) INTO count_after FROM public.notifications WHERE order_id = placed.id;
    IF repeated.id <> placed.id OR count_before <> count_after THEN RAISE EXCEPTION 'Pedido repetido duplicou avisos'; END IF;
    IF has_table_privilege('authenticated','public.notifications','INSERT') OR
       has_column_privilege('authenticated','public.notifications','title','UPDATE') OR
       has_function_privilege('authenticated','public.emit_notification(uuid,text,text,text,text,uuid,uuid,text)','EXECUTE') THEN
      RAISE EXCEPTION 'Usuário pode fabricar avisos'; END IF;

    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND type = 'new_order' AND link LIKE '%pedido=' || placed.code || '%') THEN
      RAISE EXCEPTION 'Responsável não recebeu novo pedido com destino'; END IF;
    IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id <> owner_id) THEN RAISE EXCEPTION 'Responsável leu avisos de terceiros'; END IF;
    PERFORM public.restaurant_order_action(placed.id,'accept',NULL);
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND type = 'order_accepted') THEN RAISE EXCEPTION 'Aceite não notificou cliente'; END IF;

    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
    PERFORM public.restaurant_order_action(placed.id,'preparing',NULL);
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND type = 'order_preparing') THEN RAISE EXCEPTION 'Preparo não notificou cliente'; END IF;

    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
    PERFORM public.restaurant_order_action(placed.id,'ready',NULL);
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND type = 'order_ready') THEN RAISE EXCEPTION 'Pedido pronto não notificou cliente'; END IF;

    PERFORM set_config('request.jwt.claim.sub', admin_id::text, true);
    PERFORM public.admin_order_action(placed.id,'advance',NULL);
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND type = 'order_delivered') THEN RAISE EXCEPTION 'Conclusão não notificou cliente'; END IF;
    SELECT id INTO notice_id FROM public.notifications WHERE order_id = placed.id AND type = 'order_received';
    UPDATE public.notifications SET read_at = now() WHERE id = notice_id;
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE id = notice_id AND read_at IS NOT NULL) THEN RAISE EXCEPTION 'Leitura individual não persistiu'; END IF;
    UPDATE public.notifications SET read_at = now() WHERE order_id = placed.id AND read_at IS NULL;
    IF EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id AND read_at IS NULL) THEN RAISE EXCEPTION 'Leitura coletiva não persistiu'; END IF;

    PERFORM set_config('request.jwt.claim.sub', other_owner_id::text, true);
    IF EXISTS (SELECT 1 FROM public.notifications WHERE order_id = placed.id) THEN RAISE EXCEPTION 'Outro restaurante acessou avisos'; END IF;
    UPDATE public.notifications SET read_at = now() WHERE id = notice_id;
    GET DIAGNOSTICS count_after = ROW_COUNT;
    IF count_after <> 0 THEN RAISE EXCEPTION 'Outro usuário alterou aviso'; END IF;

    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    rejected := public.place_order_v3(gen_random_uuid(), restaurant_id, jsonb_build_array(jsonb_build_object('product_id',product_id,'quantity',2)),
      'pix','pickup',NULL,'{}'::jsonb,NULL,NULL,NULL,'Cliente de teste','93999990000');
    PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
    PERFORM public.restaurant_order_action(rejected.id,'reject','Teste de recusa transacional');
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = rejected.id AND type = 'order_cancelled' AND message LIKE 'O restaurante recusou%') THEN
      RAISE EXCEPTION 'Recusa não notificou cliente'; END IF;
    PERFORM set_config('request.jwt.claim.sub', admin_id::text, true);
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE order_id = rejected.id AND type = 'admin_order_cancelled') THEN
      RAISE EXCEPTION 'Cancelamento não notificou administrador'; END IF;
    IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id <> admin_id) THEN RAISE EXCEPTION 'Administrador leu avisos de terceiros'; END IF;
    PERFORM set_config('request.jwt.claim.sub', customer_id::text, true);
    IF EXISTS (SELECT 1 FROM public.notifications WHERE type LIKE 'admin_%') THEN RAISE EXCEPTION 'Cliente acessou avisos administrativos'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE id = notice_id AND read_at IS NOT NULL) THEN RAISE EXCEPTION 'Leitura perdida após troca de identidade'; END IF;

    RAISE SQLSTATE 'ZX001' USING MESSAGE = 'Testes concluídos; desfazer somente dados desta transação';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: pedido, novo aviso restaurante, idempotência, aceite, preparo, pronto, conclusão, leitura individual/coletiva, persistência, isolamento, fabricação bloqueada, recusa e administrador. Dados de teste revertidos.';
  END;
END;
$test$;