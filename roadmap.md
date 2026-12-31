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
- [x] Cadastrar ASAAS_WALLET_ID no ambiente seguro existente e verificar leitura de carteira pela conexão Sandbox.
- [x] Documentar armazenamento e recuperação futuros das carteiras individuais por restaurante, sem migração ou split.
- [x] Responsável confirmou que a carteira principal já salva pertence ao Sandbox; manter carteira e conexão existentes.
- [x] Investigar falha de gerenciamento: banco acessível; CLI sem token de Management API. Documentar reautorização da organização, inspeção no painel e login local seguro, sem transferir Secrets gerenciados.
- Inventário remoto de Edge Functions e Secrets não confirmado; investigação opcional, não bloqueia a arquitetura TanStack escolhida pelo responsável.
- Não avançar para cobranças, Pix, split, webhooks ou produção sem nova autorização.

# Asaas — Etapa 2 (validação técnica)
- [x] Confirmar Sandbox e consultas autenticadas pelo caminho de credenciais do servidor: Asaas e Supabase HTTP 200, sem escrita ou conteúdo sensível.
- [x] Auditar RLS, grants e trigger dos pedidos; distinguir autorização do usuário de service_role, que bypassa RLS.
- [x] Documentar arquitetura, webhook futuro, vínculo de cobranças, idempotência e limites em ASAAS_STAGE2.md.
- [ ] Etapa 3: aguardar autorização explícita para implementar cobranças Pix Sandbox e a persistência financeira necessária; nenhum pagamento ou webhook criado.
