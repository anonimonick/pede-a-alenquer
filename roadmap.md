# Etapa 4
- [x] Local demo signup, login, session and honest recovery screen.
- [x] Account profile, addresses, orders, favorites and logout confirmation.
- [x] Header, restaurant hearts and checkout profile/address integration.
- [x] Preserve earlier stages; validate rules and desktop/mobile account-to-order flow.
# Integração Supabase
- [x] Login, cadastro, recuperação e nova senha reais.
- [x] Perfil, endereços, favoritos e histórico de pedidos no banco.
- [x] Pedido gravado no banco com preços recalculados no servidor.
- [x] Cardápio do cliente usa preços, disponibilidade e produtos novos do banco.
# Painel do restaurante
- [x] Acesso por vínculo restaurant_staff, dashboard, pedidos com transições validadas no banco.
- [x] Cardápio e categorias editáveis por gerentes; abrir/fechar respeitando suspensão.
- [x] Avisos Realtime pela tabela notifications; pedidos mantêm polling e atualização ao receber avisos, sem publicar orders.
# Painel administrativo
- [x] /admin com dashboard, restaurantes (aprovar/suspender/reativar/editar/vínculos), usuários, pedidos com filtros, configurações e histórico.
- [ ] Definir modelo comercial (comissões) antes de qualquer cálculo de receita.
# Notificações e comunicação
- [x] Auditar pedidos, permissões e ausência de notificações; criar persistência e eventos no banco.
- [x] Central compartilhada, leitura, som opcional, Realtime com recuperação segura e links diretos.
- [x] Testar regras, isolamento e interface; documentar limites de push, WhatsApp e e-mail.
- [ ] Confirmar recebimento Realtime e novo login entre contas no navegador: Supabase externo sem sessão de teste gerenciada.
- [ ] Ativar push fechado, WhatsApp e e-mail: aguardam autorização, escolha dos serviços e credenciais externas.

# Asaas — Etapa 1 (somente Sandbox)
- [x] Auditar integração existente e conectar Asaas Sandbox com credenciais seguras.
- [x] Validar comunicação de leitura com Asaas e conexão com Supabase, sem alterar checkout, pedidos ou RLS.
- [ ] Cadastrar ASAAS_WALLET_ID com o responsável; confirmar separadamente eventuais Secrets e Edge Functions no Supabase externo.
- Não avançar para cobranças, Pix, split, webhooks ou produção sem nova autorização.
