# Pede Aí — relatório de notificações

## Implementado
- Central de sino no cabeçalho compartilhado do cliente, `/painel` e `/admin`, com contador exato, lista persistente, leitura individual/coletiva, horário de Belém, paginação, estados vazios e acesso aos detalhes.
- Avisos reais criados por gatilhos transacionais: pedido recebido, aceito, recusado/cancelado, em preparação, pronto, saída e conclusão; atribuição/alteração de entregador autorizado e mudanças de pagamento já existentes.
- Responsáveis vinculados recebem novos pedidos e atualizações feitas por outras pessoas. O aviso abre o pedido e seleciona o restaurante correto. Contadores do painel se atualizam ao receber o evento.
- Administradores recebem novos cadastros pendentes, suspensões e cancelamentos. Responsáveis recebem aprovação, suspensão, reativação e mudança de vínculo.
- Toast discreto sem interromper ações, deduplicação por evento, som desligado por padrão e preferência por conta. O navegador só libera som após interação.
- Realtime habilitado **somente em `notifications`**, inscrição única por identidade, encerramento ao sair e recuperação por consulta a cada 10 segundos/retorno à aba. Os pedidos mantêm o polling existente.

## Banco e segurança
Foram aproveitados `orders`, `order_items`, `restaurants`, `restaurant_staff`, `profiles`, `user_roles` e os procedimentos atuais de pedido. O checkout, preços e regras de transição não foram modificados.

Criadas:
- `notifications`: destinatário, tipo, título, mensagem, pedido/restaurante, destino, chave de evento, leitura e horários. Não contém telefone ou endereço do cliente.
- `push_subscriptions`: armazenamento privado de futuras inscrições de dispositivos. **Nenhuma inscrição é criada pelo app nesta etapa.**

Políticas novas permitem apenas leitura/marcação dos próprios avisos. Avisos administrativos exigem papel atual de administrador; os do painel exigem vínculo atual; os de entregador exigem papel atual de entregador. Perder uma permissão bloqueia os avisos restritos. Usuários não podem inserir, apagar, trocar destinatário ou editar conteúdo; o emissor interno não é executável por clientes. Inscrições futuras são gerenciadas somente pelo dono. Permissões automáticas herdadas do Supabase foram removidas explicitamente.

## Testes executados
- **81 testes automatizados passaram**, incluindo 12 novos testes de central, isolamento, leitura, duplicação, destinos e encerramento de inscrições.
- Testes reais no PostgreSQL com identidades das contas existentes e papel `authenticated`: pedido pela `place_order_v3`, novo aviso ao responsável, idempotência, aceite, preparo, pronto, conclusão por administrador, leitura individual/coletiva, persistência após troca de identidade, isolamento entre restaurantes e clientes, recusa, aviso ao administrador e bloqueio de fabricação.
- Testes adicionais no PostgreSQL: novo restaurante, aprovação, suspensão, reativação, duas suspensões reais na mesma transação, remoção de vínculo, isolamento, saída e conclusão de entrega e leitura com as políticas finais.
- Todas as gravações dos testes SQL foram revertidas ao final. Não foram apagados pedidos/cadastros existentes.
- Playwright no computador (1280×1800) e celular (390×844): sino, central sem login, limites da tela, Escape, retorno do foco, botão de entrar e destino correto; nenhum erro de página.
- Compilação verificada pelos registros do aplicativo: sem erros.

Falhas encontradas e corrigidas: referência ambígua no teste SQL; permissões amplas herdadas nas tabelas novas; identificação de suspensões distintas no mesmo instante; espera da animação de fechamento no teste visual. Não há falha conhecida nos testes reexecutados.

**Não verificado:** login/logout e entrega Realtime autenticada entre navegadores contra o Supabase externo. Esta sessão não dispõe de sessão de teste gerenciada para esse projeto; testes PostgreSQL de identidade não substituem esse fluxo de navegador. O teste visual executado foi sem login. Não existe conta autorizada com papel `courier`; não foi concedido esse papel só para testar. Atribuição e atuação de entregador permanecem preparadas, não são um painel de entregador implementado.

## Push, WhatsApp e e-mail
**Push com o aplicativo fechado não funciona ainda.** Não existe serviço de envio, chave privada, worker de mensagens ou instalação PWA. A URL de preview usa HTTPS; o app ainda não foi publicado. Não há solicitação automática de permissão.

Há um botão opcional para permitir avisos **enquanto a aba está aberta** em navegadores compatíveis. Isso usa a API de avisos do navegador, não web push, e não garante funcionamento em celulares que exigem um worker. Nada é enviado por WhatsApp ou e-mail.

Para ativar futuramente:
- **Web Push:** domínio publicado HTTPS, autorização do usuário por dispositivo, worker dedicado de mensagens, par VAPID (privada somente no servidor), endereço de contato e envio seguro com tentativas, deduplicação e limpeza de inscrições inválidas. O protocolo Web Push/VAPID não exige assinatura de provedor; hospedagem/execução pode ter custos. Alternativa: Firebase Cloud Messaging com projeto Firebase e credenciais de servidor, sujeita às condições e custos do serviço.
- **WhatsApp:** autorização para Meta WhatsApp Business Cloud API ou provedor escolhido, número empresarial, conta Business, token privado, webhook verificado e modelos aprovados/consentimento. Meta e/ou provedor cobram conforme país, categoria, mensagens e plano; valores precisam ser consultados antes da contratação.
- **E-mail de pedidos:** autorização para provedor como Resend, SES ou outro SMTP, domínio remetente validado com SPF/DKIM/DMARC, credencial privada e controle de entregas/tentativas. Custos e franquias dependem do provedor e volume. A autenticação Supabase existente não é alterada.

Nenhum serviço pago foi contratado ou conectado. Os eventos persistidos oferecem uma base para futuras integrações, mas fila de envio, worker e transportes ainda precisam ser implementados após autorização.

## Arquivos principais
`notification-context.tsx`, `notification-rules.ts`, `NotificationCenter.tsx`, `notifications.css`; integração em `__root.tsx`, `PedeApp.tsx`, `account-context.tsx`, `RestaurantPanel.tsx`, `AdminPanel.tsx`, rotas `painel.tsx`/`admin.tsx`; testes `notification-rules.test.ts`, `notification-context.test.tsx`, `notification-database.sql` e migrações gerenciadas pelo Supabase. `AGENTS.md` e `roadmap.md` registram arquitetura e dependências.

O Supabase continua apontando 15 avisos anteriores sobre execução de funções e proteção contra senhas vazadas. Não foram introduzidos por estas mudanças nem removidos fora do escopo.