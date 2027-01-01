import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('@/integrations/supabase/client.server',()=>({supabaseAdmin:{rpc:mocks.rpc}}));
import { createPix, readPix } from '@/lib/pix.server';
const order={id:'order',customer_id:'owner',total:10,payment_method:'pix',payment_status:'pending',status:'received',customer_name:'Cliente de teste'};
const attempt={id:'attempt',order_id:'order',user_id:'owner',amount_cents:1000,status:'creating',asaas_customer_id:null,asaas_payment_id:null,lease_id:'lease',creation_started_at:null,created_at:new Date().toISOString()};
function client(row:object|null=order){const query={select:vi.fn(),eq:vi.fn(),maybeSingle:vi.fn(async()=>({data:row,error:null}))};query.select.mockReturnValue(query);query.eq.mockReturnValue(query);return {from:()=>query} as never;}
function respond(data:unknown){return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});}
describe('Servidor Pix: segurança e idempotência',()=>{
  beforeEach(()=>{vi.stubEnv('ASAAS_CONNECTION_KEY','test-connection');vi.stubEnv('LOVABLE_API_KEY','test-auth');vi.stubEnv('ASAAS_WALLET_ID','sandbox-account');mocks.rpc.mockReset();mocks.rpc.mockImplementation(async(name:string,args:Record<string,unknown>)=>{
    if(name==='claim_sandbox_pix')return {data:{attempt,acquired:true},error:null};
    if(name==='mark_sandbox_pix_post')return {data:true,error:null};
    if(name==='finish_sandbox_pix')return {data:{...attempt,status:args['_status'],asaas_customer_id:args['_customer'],asaas_payment_id:args['_payment']},error:null};
    return {data:{...attempt,status:'pending',asaas_payment_id:'pay'},error:null};
  });});
  afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
  it('não consulta o provedor para pedido de outra conta',async()=>{const fetch=vi.fn();vi.stubGlobal('fetch',fetch);await expect(createPix(client(null),'other',{code:'code',cpfCnpj:'',consent:true})).rejects.toThrow('Pedido indisponível');expect(fetch).not.toHaveBeenCalled();});
  it('bloqueia conta diferente antes de qualquer POST',async()=>{const fetch=vi.fn(async()=>respond({data:[{id:'different-account'}]}));vi.stubGlobal('fetch',fetch);await expect(createPix(client(),'owner',{code:'code',cpfCnpj:'',consent:true})).rejects.toThrow('configuração Sandbox');expect(fetch).toHaveBeenCalledTimes(1);expect(mocks.rpc).not.toHaveBeenCalled();});
  it('não cria cobrança sem chave Pix',async()=>{const fetch=vi.fn(async(url:string)=>respond(url.endsWith('wallets/')?{data:[{id:'sandbox-account'}]}:{data:[]}));vi.stubGlobal('fetch',fetch);await expect(createPix(client(),'owner',{code:'code',cpfCnpj:'52998224725',consent:true})).rejects.toThrow('Cadastre uma chave Pix');expect(fetch.mock.calls.every(call=>call.length===1)).toBe(true);expect(mocks.rpc.mock.calls.some(c=>c[0]==='mark_sandbox_pix_post')).toBe(false);});
  it('não repete POST quando a criação anterior é incerta',async()=>{mocks.rpc.mockResolvedValueOnce({data:{attempt:{...attempt,creation_started_at:new Date().toISOString()},acquired:true},error:null});const fetch=vi.fn(async(url:string)=>respond(url.endsWith('wallets/')?{data:[{id:'sandbox-account'}]}:{data:[]}));vi.stubGlobal('fetch',fetch);await expect(createPix(client(),'owner',{code:'code',cpfCnpj:'',consent:true})).rejects.toThrow('resultado incerto');expect(fetch).toHaveBeenCalledTimes(2);});
  it('sem consentimento não envia dados ao Asaas',async()=>{const fetch=vi.fn();vi.stubGlobal('fetch',fetch);await expect(createPix(client(),'owner',{code:'code',cpfCnpj:'',consent:false})).rejects.toThrow('Autorize');expect(fetch).not.toHaveBeenCalled();});
  it('consulta não adquirida usa apenas o registro local',async()=>{mocks.rpc.mockResolvedValueOnce({data:{attempt:{...attempt,status:'pending',asaas_payment_id:'pay'},acquired:false},error:null});const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const result=await readPix(client(),'owner','code');expect(result.status).toBe('pending');expect(fetch).not.toHaveBeenCalled();});
  it('gera com o total do banco e devolve QR sem identificadores internos',async()=>{
    const payment={id:'pay',externalReference:'order',value:10,status:'PENDING',billingType:'PIX'};
    const fetch=vi.fn(async(url:string,init?:RequestInit)=>{
      if(url.endsWith('wallets/'))return respond({data:[{id:'sandbox-account'}]});
      if(url.includes('externalReference='))return respond({data:[]});
      if(url.endsWith('pix/addressKeys'))return respond({data:[{}]});
      if(url.includes('customers?'))return respond({data:[{id:'customer'}]});
      if(url.endsWith('pixQrCode'))return respond({payload:'test-code',encodedImage:'AAAA',expirationDate:'2030-01-01'});
      if(init?.method==='POST')return respond(payment);
      throw new Error('unexpected request');
    });vi.stubGlobal('fetch',fetch);
    const result=await createPix(client(),'owner',{code:'code',cpfCnpj:'52998224725',consent:true});
    const post=fetch.mock.calls.find(c=>c[1]?.method==='POST');expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({value:10,externalReference:'order',billingType:'PIX'});expect(result.qr?.payload).toBe('test-code');expect(result).not.toHaveProperty('asaas_payment_id');
  });
});