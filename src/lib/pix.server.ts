import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { pixEligibility, validCpfCnpj, paymentMatches } from '@/features/pedeai/pix-rules';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { z } from 'zod';

const paymentSchema = z.object({ id: z.string(), externalReference: z.string().nullable().optional(), value: z.number(), originalValue: z.number().nullable().optional(), status: z.string(), billingType: z.string() });
type Payment = z.infer<typeof paymentSchema>;
const attemptSchema = z.object({ id:z.string(), order_id:z.string(), user_id:z.string(), amount_cents:z.number(), status:z.string(), asaas_customer_id:z.string().nullable(), asaas_payment_id:z.string().nullable(), lease_id:z.string().nullable(), creation_started_at:z.string().nullable(), created_at:z.string() });
type Attempt = z.infer<typeof attemptSchema>;
export type PixView = { eligible: boolean; message: string | null; status: string; exists: boolean; hasCharge: boolean; amount: number; createdAt: string | null; qr: { payload: string; image: string; expiration: string } | null };

async function asaas(path: string, body?: object): Promise<unknown> {
  const key=process.env['ASAAS_CONNECTION_KEY'], auth=process.env['LOVABLE_API_KEY'];
  if (!key || !auth) throw new Error('Asaas Sandbox não configurado.');
  const response=await fetch(`https://connector-gateway.lovable.dev/asaas/${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${auth}`,'X-Connection-Api-Key':key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  if(!response.ok){ await response.arrayBuffer(); console.error('Asaas Sandbox: requisição recusada',response.status); throw new Error(`Asaas recusou a consulta (HTTP ${response.status}). Tente novamente sem gerar outra cobrança.`); }
  return response.json();
}
async function assertSandboxAccount() {
  const wallet=process.env['ASAAS_WALLET_ID'];
  if(!wallet) throw new Error('Asaas Sandbox não configurado.');
  const wallets=z.object({data:z.array(z.object({id:z.string()}))}).parse(await asaas('wallets/'));
  // Pin to the owner-confirmed Sandbox wallet. A different/production account fails before any POST.
  if(!wallets.data.some(item=>item.id===wallet)) throw new Error('Operação bloqueada: configuração Sandbox não autorizada.');
}
async function ownedOrder(client:SupabaseClient<Database>,uid:string,code:string) {
  const {data,error}=await client.from('orders').select('id,customer_id,total,payment_method,payment_status,status,customer_name').eq('code',code).eq('customer_id',uid).maybeSingle();
  if(error||!data) throw new Error('Pedido indisponível para esta conta.');
  return data;
}
async function rpc(name:'claim_sandbox_pix'|'mark_sandbox_pix_post'|'finish_sandbox_pix'|'confirm_sandbox_pix',args:Record<string,unknown>) {
  const {data,error}=await supabaseAdmin.rpc(name,args as never);
  if(error) throw new Error('Não foi possível registrar o pagamento com segurança.');
  return data;
}
async function finish(a:Attempt,status:string,customer:string|null=a.asaas_customer_id,payment:string|null=a.asaas_payment_id) {
  return attemptSchema.parse(await rpc('finish_sandbox_pix',{_id:a.id,_lease:a.lease_id,_customer:customer,_payment:payment,_status:status}));
}
function view(order:Awaited<ReturnType<typeof ownedOrder>>,uid:string,a:Attempt|null):PixView {
  const reason=pixEligibility(order,uid);
  return {eligible:!reason,message:reason,status:a?.status??order.payment_status,exists:Boolean(a),hasCharge:Boolean(a?.asaas_payment_id),amount:Math.round(Number(order.total)*100),createdAt:a?.created_at??null,qr:null};
}
async function confirm(a:Attempt,p:Payment) {
  if(!paymentMatches(p,a)) throw new Error('Pagamento incompatível com o pedido. Nenhuma confirmação foi aplicada.');
  return attemptSchema.parse(await rpc('confirm_sandbox_pix',{_id:a.id,_payment:p.id,_reference:p.externalReference,_amount:Math.round((p.originalValue??p.value)*100),_status:p.status}));
}
export async function readPix(client:SupabaseClient<Database>,uid:string,code:string):Promise<PixView> {
  const order=await ownedOrder(client,uid,code);
  const result=await rpc('claim_sandbox_pix',{_order_id:order.id,_user_id:uid,_checking:true});
  if(!result)return view(order,uid,null);
  const claim=z.object({attempt:attemptSchema,acquired:z.boolean()}).parse(result);let a=claim.attempt;
  if(claim.acquired){
    try {
      if(!a.asaas_payment_id && a.creation_started_at){
        await assertSandboxAccount();
        const list=z.object({data:z.array(paymentSchema)}).parse(await asaas(`payments?externalReference=${encodeURIComponent(order.id)}&limit=100`));
        if(list.data.length>1)throw new Error('Cobranças duplicadas exigem revisão.');
        if(list.data[0])a=await finish(a,'pending',a.asaas_customer_id,list.data[0].id);
      }
      if(a.asaas_payment_id){ await assertSandboxAccount(); const p=paymentSchema.parse(await asaas(`payments/${encodeURIComponent(a.asaas_payment_id)}`));a=await confirm(a,p); }
      a=await finish(a,a.status);
    } catch(e){await finish(a,a.status);throw e;}
  }
  return view(order,uid,a);
}
export async function createPix(client:SupabaseClient<Database>,uid:string,input:{code:string;cpfCnpj:string;consent:boolean}):Promise<PixView> {
  const order=await ownedOrder(client,uid,input.code);
  const reason=pixEligibility(order,uid);if(reason)throw new Error(reason);
  if(!input.consent)throw new Error('Autorize o envio dos dados ao Asaas Sandbox.');
  await assertSandboxAccount();
  const claim=z.object({attempt:attemptSchema,acquired:z.boolean()}).parse(await rpc('claim_sandbox_pix',{_order_id:order.id,_user_id:uid,_checking:false}));let a=claim.attempt;
  if(!claim.acquired)return {...view(order,uid,a),message:'Uma consulta já está em andamento. Aguarde e consulte novamente.'};
  try {
    if(!a.asaas_payment_id){
      const listed=z.object({data:z.array(paymentSchema)}).parse(await asaas(`payments?externalReference=${encodeURIComponent(order.id)}&limit=100`));
      if(listed.data.length>1)throw new Error('Há mais de uma cobrança associada. A geração foi bloqueada para revisão.');
      const existing=listed.data[0];
      if(existing){a=await finish(a,'pending',a.asaas_customer_id,existing.id);return recoverQr(order,uid,a,existing);}
      if(a.creation_started_at)throw new Error('A criação anterior tem resultado incerto. Não será feita outra cobrança; consulte novamente mais tarde.');
      const keys=z.object({data:z.array(z.unknown())}).parse(await asaas('pix/addressKeys'));
      if(!keys.data.length)throw new Error('Cadastre uma chave Pix na conta Asaas Sandbox antes de gerar o código.');
      if(!validCpfCnpj(input.cpfCnpj))throw new Error('Informe um CPF ou CNPJ válido.');
      const cpfCnpj=input.cpfCnpj.replace(/\D/g,'');
      const customers=z.object({data:z.array(z.object({id:z.string()}))}).parse(await asaas(`customers?cpfCnpj=${encodeURIComponent(cpfCnpj)}&limit=1`));
      const customer=customers.data[0]?.id??z.object({id:z.string()}).parse(await asaas('customers',{name:order.customer_name,cpfCnpj,notificationDisabled:true})).id;
      if(!await rpc('mark_sandbox_pix_post',{_id:a.id,_lease:a.lease_id}))throw new Error('Geração já iniciada; consulte novamente.');
      a={...a,creation_started_at:new Date().toISOString()};
      // At most one external POST per order; timeout recovery searches externalReference, never repeats POST.
      const payment=paymentSchema.parse(await asaas('payments',{customer,billingType:'PIX',value:a.amount_cents/100,dueDate:new Date().toISOString().slice(0,10),externalReference:order.id,description:'Pede Aí — teste Sandbox'}));
      a=await finish(a,'pending',customer,payment.id);
      return recoverQr(order,uid,a,payment);
    }
    const payment=paymentSchema.parse(await asaas(`payments/${encodeURIComponent(a.asaas_payment_id)}`));
    a=await finish(a,a.status);return recoverQr(order,uid,a,payment);
  } catch(e){await finish(a,a.creation_started_at?'uncertain':a.status);throw e;}
}
async function recoverQr(order:Awaited<ReturnType<typeof ownedOrder>>,uid:string,a:Attempt,p:Payment):Promise<PixView> {
  a=await confirm(a,p);const result=view(order,uid,a);
  if(a.status==='paid'||a.status==='refunded')return result;
  if(!['PENDING','OVERDUE'].includes(p.status))return {...result,message:'A cobrança não está disponível para pagamento.'};
  const qr=z.object({payload:z.string().max(10000),encodedImage:z.string().max(500000),expirationDate:z.string()}).parse(await asaas(`payments/${encodeURIComponent(p.id)}/pixQrCode`));
  if(!/^[A-Za-z0-9+/=\r\n]+$/.test(qr.encodedImage))throw new Error('Imagem Pix inválida.');
  return {...result,qr:{payload:qr.payload,image:qr.encodedImage,expiration:qr.expirationDate}};
}