CREATE TABLE public.order_payment_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.orders(id), user_id uuid NOT NULL,
 environment text NOT NULL DEFAULT 'sandbox', amount_cents integer NOT NULL, status text NOT NULL DEFAULT 'creating',
 asaas_customer_id text, asaas_payment_id text UNIQUE, creation_started_at timestamptz,
 lease_id uuid, locked_until timestamptz, last_checked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(order_id,environment)
);
GRANT SELECT ON public.order_payment_attempts TO authenticated;
GRANT ALL ON public.order_payment_attempts TO service_role;
ALTER TABLE public.order_payment_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read own Pix attempts" ON public.order_payment_attempts FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE INDEX order_payment_attempts_user_idx ON public.order_payment_attempts(user_id);
CREATE OR REPLACE FUNCTION public.guard_sandbox_attempt() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.environment <> 'sandbox' OR NEW.amount_cents < 500 OR NEW.status NOT IN ('creating','uncertain','pending','paid','refunded','failed') THEN RAISE EXCEPTION 'Tentativa Pix inválida'; END IF;
 IF TG_OP='UPDATE' AND (NEW.order_id IS DISTINCT FROM OLD.order_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.environment IS DISTINCT FROM OLD.environment OR NEW.amount_cents IS DISTINCT FROM OLD.amount_cents) THEN RAISE EXCEPTION 'Identificação do pagamento imutável'; END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
CREATE TRIGGER guard_sandbox_attempt BEFORE INSERT OR UPDATE ON public.order_payment_attempts FOR EACH ROW EXECUTE FUNCTION public.guard_sandbox_attempt();
CREATE OR REPLACE FUNCTION public.claim_sandbox_pix(_order_id uuid,_user_id uuid,_checking boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o orders; a order_payment_attempts; token uuid;
BEGIN
 SELECT * INTO o FROM orders WHERE id=_order_id AND customer_id=_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pedido indisponível'; END IF;
 SELECT * INTO a FROM order_payment_attempts WHERE order_id=o.id AND environment='sandbox' FOR UPDATE;
 IF NOT FOUND THEN
  IF _checking THEN RETURN NULL; END IF;
  IF o.status IN ('cancelled','delivered') OR o.payment_method<>'pix' OR o.payment_status<>'pending' OR round(o.total*100)<500 THEN RAISE EXCEPTION 'Pedido não elegível para Pix Sandbox'; END IF;
  INSERT INTO order_payment_attempts(order_id,user_id,amount_cents) VALUES(o.id,_user_id,round(o.total*100)) RETURNING * INTO a;
 END IF;
 IF a.status IN ('paid','refunded','failed') THEN RETURN jsonb_build_object('attempt',to_jsonb(a),'acquired',false); END IF;
 IF a.locked_until>now() OR (_checking AND a.last_checked_at>now()-interval '20 seconds') THEN RETURN jsonb_build_object('attempt',to_jsonb(a),'acquired',false); END IF;
 token:=gen_random_uuid();
 UPDATE order_payment_attempts SET lease_id=token,locked_until=now()+interval '2 minutes',last_checked_at=CASE WHEN _checking THEN now() ELSE last_checked_at END WHERE id=a.id RETURNING * INTO a;
 RETURN jsonb_build_object('attempt',to_jsonb(a),'acquired',true);
END $$;
CREATE OR REPLACE FUNCTION public.mark_sandbox_pix_post(_id uuid,_lease uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE order_payment_attempts SET creation_started_at=now() WHERE id=_id AND lease_id=_lease AND locked_until>now() AND creation_started_at IS NULL;
 RETURN FOUND;
END $$;
CREATE OR REPLACE FUNCTION public.finish_sandbox_pix(_id uuid,_lease uuid,_customer text,_payment text,_status text) RETURNS public.order_payment_attempts LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a order_payment_attempts;
BEGIN
 UPDATE order_payment_attempts SET asaas_customer_id=coalesce(_customer,asaas_customer_id),asaas_payment_id=coalesce(_payment,asaas_payment_id),status=_status,locked_until=NULL,lease_id=NULL
 WHERE id=_id AND lease_id=_lease AND status NOT IN ('paid','refunded','failed') RETURNING * INTO a;
 IF NOT FOUND THEN SELECT * INTO a FROM order_payment_attempts WHERE id=_id; END IF;
 RETURN a;
END $$;
CREATE OR REPLACE FUNCTION public.confirm_sandbox_pix(_id uuid,_payment text,_reference uuid,_amount integer,_status text) RETURNS public.order_payment_attempts LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a order_payment_attempts; o orders;
BEGIN
 SELECT * INTO a FROM order_payment_attempts WHERE id=_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tentativa não encontrada'; END IF;
 SELECT * INTO o FROM orders WHERE id=a.order_id FOR UPDATE;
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
REVOKE ALL ON FUNCTION public.claim_sandbox_pix(uuid,uuid,boolean),public.mark_sandbox_pix_post(uuid,uuid),public.finish_sandbox_pix(uuid,uuid,text,text,text),public.confirm_sandbox_pix(uuid,text,uuid,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_sandbox_pix(uuid,uuid,boolean),public.mark_sandbox_pix_post(uuid,uuid),public.finish_sandbox_pix(uuid,uuid,text,text,text),public.confirm_sandbox_pix(uuid,text,uuid,integer,text) TO service_role;