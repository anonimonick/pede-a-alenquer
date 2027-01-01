import { describe, expect, it } from 'vitest';
import { pixEligibility, paymentMatches, validCpfCnpj } from '@/features/pedeai/pix-rules';
const order={id:'order',customer_id:'owner',total:10,payment_method:'pix',payment_status:'pending',status:'received'};
describe('Pix exclusivamente vinculado ao pedido',()=>{
  it('aceita somente o proprietário',()=>{expect(pixEligibility(order,'other')).not.toBeNull();expect(pixEligibility(order,'owner')).toBeNull();});
  it('exige pelo menos cinco reais do valor armazenado',()=>{expect(pixEligibility({...order,total:4.99},'owner')).not.toBeNull();expect(pixEligibility({...order,total:5},'owner')).toBeNull();});
  it('rejeita pedidos finalizados e pagamento não pendente',()=>{for(const status of ['cancelled','delivered'])expect(pixEligibility({...order,status},'owner')).not.toBeNull();expect(pixEligibility({...order,payment_status:'paid'},'owner')).not.toBeNull();});
  it('não cobra outra forma de pagamento',()=>{expect(pixEligibility({...order,payment_method:'cash'},'owner')).not.toBeNull();});
  it('valida os dígitos verificadores do documento',()=>{expect(validCpfCnpj('529.982.247-25')).toBe(true);expect(validCpfCnpj('11.222.333/0001-81')).toBe(true);expect(validCpfCnpj('111.111.111-11')).toBe(false);expect(validCpfCnpj('52998224724')).toBe(false);});
  it('exige referência, id, valor e PIX exatos para confirmar',()=>{const attempt={order_id:'order',amount_cents:1000,asaas_payment_id:'pay'};const payment={id:'pay',externalReference:'order',value:10,billingType:'PIX'};expect(paymentMatches(payment,attempt)).toBe(true);for(const change of [{id:'other'},{externalReference:'other'},{value:11},{billingType:'CREDIT_CARD'}])expect(paymentMatches({...payment,...change},attempt)).toBe(false);});
  it('usa valor original quando há juros ou desconto',()=>{expect(paymentMatches({id:'pay',externalReference:'order',value:12,originalValue:10,billingType:'PIX'},{order_id:'order',amount_cents:1000,asaas_payment_id:'pay'})).toBe(true);});
});