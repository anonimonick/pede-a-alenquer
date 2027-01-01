import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { createSandboxPix, getSandboxPix } from '@/lib/pix.functions';
import { useAccount } from './account-context';
import { money } from './checkout-rules';

export function PixPayment({ code }: { code: string }) {
  const account=useAccount();
  const read=useServerFn(getSandboxPix),create=useServerFn(createSandboxPix),cache=useQueryClient();
  const [cpfCnpj,setCpfCnpj]=useState(''),[consent,setConsent]=useState(false),[copyMessage,setCopyMessage]=useState('');
  const key=['sandbox-pix',account.userId,code];
  const query=useQuery({queryKey:key,queryFn:()=>read({data:{code}}),enabled:Boolean(account.userId),retry:false,
    refetchInterval:q=>{const a=q.state.data;return a?.exists&&['pending','creating','uncertain'].includes(a.status)&&a.createdAt&&Date.now()-Date.parse(a.createdAt)<300000?25000:false;},refetchOnWindowFocus:false});
  const mutation=useMutation({mutationFn:()=>create({data:{code,cpfCnpj,consent}}),retry:false,onSuccess:result=>{setCpfCnpj('');cache.setQueryData(key,result);void account.ensureOrder(code);}});
  // Keep the QR from the explicit action while polling returns only authoritative status.
  const state=query.data;
  const qr=mutation.data?.qr;
  if(!account.userId)return null;
  if(query.isPending)return <section className="checkout-section"><p role="status">Consultando Pix Sandbox…</p></section>;
  if(state&&!state.eligible&&!state.exists&&state.status!=='paid')return null;
  const paid=state?.status==='paid',terminal=paid||state?.status==='refunded'||state?.status==='failed';
  return <section className="checkout-section pix-payment" aria-label="Pagamento Pix Sandbox">
    <span className="menu-demo">Asaas Sandbox · sem cobrança real</span>
    <h2>Pix de teste</h2>
    <p>Este código é exclusivo do Sandbox. Não tente pagar pelo aplicativo do seu banco. Simule o pagamento no painel Asaas Sandbox.</p>
    {state&&<p><strong>{money(state.amount)}</strong> · {paid?'Pagamento confirmado no Sandbox':state.status==='refunded'?'Pagamento estornado':state.exists?'Aguardando confirmação':'Nenhuma cobrança gerada'}</p>}
    {query.error&&<p role="alert" className="field-error">{query.error.message}</p>}
    {!terminal&&<>
      {!state?.hasCharge&&<label className="checkout-field">CPF ou CNPJ do pagador<input aria-label="CPF ou CNPJ do pagador" autoComplete="off" inputMode="numeric" maxLength={25} value={cpfCnpj} onChange={e=>setCpfCnpj(e.target.value)}/></label>}
      <label className="check-row"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>Autorizo enviar nome e CPF/CNPJ ao Asaas Sandbox para gerar esta cobrança de teste.</label>
      <Button className="pa-primary" disabled={mutation.isPending||!consent} onClick={()=>mutation.mutate()}>{mutation.isPending?'Consultando Asaas…':state?.exists?'Recuperar código Pix Sandbox':'Gerar Pix Sandbox'}</Button>
      {qr&&<div className="pix-code"><img src={`data:image/png;base64,${qr.image}`} width={240} height={240} alt="QR Code Pix de teste Sandbox"/><label className="checkout-field">Pix copia e cola<textarea aria-label="Pix copia e cola" readOnly rows={3} value={qr.payload}/></label><Button variant="outline" onClick={()=>{void navigator.clipboard.writeText(qr.payload).then(()=>setCopyMessage('Código de teste copiado.'),()=>setCopyMessage('Não foi possível copiar. Selecione o código acima.'));}}>Copiar código de teste</Button><p>Validade: {new Date(qr.expiration).toLocaleString('pt-BR')}</p><p role="status">{copyMessage}</p></div>}
      <Button variant="outline" disabled={query.isFetching} onClick={()=>{void query.refetch().then(()=>account.ensureOrder(code));}}>Já simulei o pagamento — verificar</Button>
      <p>Verificamos automaticamente por até 5 minutos. Depois, use o botão de verificação. Uma tentativa incerta nunca gera outra cobrança automaticamente.</p>
    </>}
    {mutation.error&&<p role="alert" className="field-error">{mutation.error.message}</p>}
    {mutation.data?.message&&<p role="status">{mutation.data.message}</p>}
    {paid&&<p role="status">Pagamento confirmado pelo Asaas Sandbox. Nenhum dinheiro real foi movimentado.</p>}
  </section>;
}