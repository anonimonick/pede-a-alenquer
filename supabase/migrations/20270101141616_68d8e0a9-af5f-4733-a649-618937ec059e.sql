ALTER POLICY "Customers read own Pix attempts" ON public.order_payment_attempts USING (user_id=(SELECT auth.uid()));
CREATE OR REPLACE FUNCTION public.confirm_sandbox_pix(_id uuid,_payment text,_reference uuid,_amount integer,_status text) RETURNS public.order_payment_attempts LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a order_payment_attempts; o orders; oid uuid;
BEGIN
 SELECT order_id INTO oid FROM order_payment_attempts WHERE id=_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tentativa não encontrada'; END IF;
 SELECT * INTO o FROM orders WHERE id=oid FOR UPDATE;
 SELECT * INTO a FROM order_payment_attempts WHERE id=_id FOR UPDATE;
 IF a.environment<>'sandbox' OR a.asaas_payment_id IS DISTINCT FROM _payment OR a.order_id IS DISTINCT FROM _reference OR a.amount_cents<>_amount OR round(o.total*100)<>_amount THEN RAISE EXCEPTION 'Confirmação incompatível com o pedido'; END IF;
 IF _status IN ('RECEIVED','CONFIRMED','RECEIVED_IN_CASH','AWAITING_CHARGEBACK_REVERSAL') AND a.status NOT IN ('paid','refunded','failed') THEN
  UPDATE order_payment_attempts SET status='paid' WHERE id=a.id RETURNING * INTO a;
  UPDATE orders SET payment_status='paid' WHERE id=o.id AND payment_status='pending';
 ELSIF _status='REFUNDED' AND a.status<>'refunded' THEN
  UPDATE order_payment_attempts SET status='refunded' WHERE id=a.id RETURNING * INTO a;
  UPDATE orders SET payment_status='refunded' WHERE id=o.id AND payment_status='paid';
 END IF;
 RETURN a;
END $$;
REVOKE ALL ON FUNCTION public.confirm_sandbox_pix(uuid,text,uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_sandbox_pix(uuid,text,uuid,integer,text) TO service_role;