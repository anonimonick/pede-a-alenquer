# Pede Aí — relatório técnico da Etapa 2

## Conclusão

A arquitetura está validada para iniciar a implementação da Etapa 3, após autorização explícita: servidor Lovable/TanStack para Asaas Sandbox, Supabase externo para autenticação, dados e permissões. Não é necessário transferir a conexão para Edge Functions.

Isso não significa que Pix, recebimento de eventos ou confirmação financeira estejam implementados. A validação atual é de comunicação, acesso e desenho de segurança. A implantação publicada e o fluxo ponta a ponta continuam sem teste.

## Arquitetura escolhida

```text
Aplicativo → servidor TanStack → conexão Asaas existente → Asaas Sandbox
                 ↓
           Supabase externo
           sessão, RLS, pedidos

Futuro: Asaas → endpoint público autenticado pelo provedor
               → consulta autoritativa ao Asaas
               → confirmação transacional no Supabase
```

Nenhuma segunda conexão, migração, função de pagamento ou transferência de credenciais foi realizada.

## 1. Consultas autenticadas verificadas

- A conexão já vinculada foi conferida: ambiente Sandbox e acesso pelo gateway.
- No ambiente de execução desta investigação, as variáveis de servidor `ASAAS_CONNECTION_KEY`, `LOVABLE_API_KEY` e `ASAAS_WALLET_ID` estão configuradas. Nenhum valor foi exibido.
- Um script executado no servidor consultou `GET /myAccount/status` pelo gateway, usando os dois Secrets existentes: **HTTP 200**. O corpo foi descartado sem impressão ou gravação.
- A mesma sessão consultou somente `id,total,payment_status` de no máximo um pedido pelo acesso privilegiado do servidor ao Supabase: **HTTP 200**, sem mostrar ou salvar o conteúdo.
- Consulta a pedidos com chave pública e sem sessão: **HTTP 401**, sem pedido privado retornado. Esse teste demonstra rejeição do acesso anônimo nessa requisição; não é um teste de isolamento entre dois usuários autenticados.

Esses testes exercitam o caminho de credenciais do aplicativo no sandbox de desenvolvimento. Não foi criado nem chamado um novo endpoint persistente de pagamento e não foi testado o runtime publicado.

## 2. Recebimento futuro de webhooks

A estrutura TanStack permite um handler HTTP em `src/routes/api/public/asaas-webhook.ts`, no caminho `/api/public/asaas-webhook`. O prefixo permite chamadas externas mesmo quando o site exige login, mas não autentica o provedor sozinho.

O endereço estável futuro de produção é `https://project--6b7d59e0-befc-4eac-b322-139a7092da8c.lovable.app/api/public/asaas-webhook`. **Não existe endpoint criado ou webhook registrado nesta etapa.** O aplicativo ainda não está publicado; a publicação será necessária antes de registrar esse endereço.

Quando autorizado, o handler deverá validar `asaas-access-token` contra um Secret exclusivo do webhook, validar o corpo, ramificar por tipo de evento e consultar a cobrança no Asaas antes de alterar qualquer registro. Nunca reutilizar a API Key como token de webhook. Nenhum Secret de webhook foi gerado nesta etapa.

Deduplicar pelo ID do evento, registrando-o na mesma transação da confirmação. Ignorar com HTTP 200 eventos desconhecidos, repetidos ou de cobranças sem vínculo com o aplicativo; retornar falha recuperável apenas quando não for possível concluir uma operação válida. Não confiar na ordem de chegada dos eventos.

## 3. Proteção das operações financeiras futuras

- Funções internas de pagamento deverão usar `createServerFn` com `requireSupabaseAuth`; autenticar no servidor, não apenas na página.
- Buscar o pedido sob RLS como o usuário e verificar propriedade, situação, forma de pagamento e elegibilidade antes de usar credenciais externas. Não aceitar um pedido de outra pessoa ou autorização baseada em campos enviados pelo navegador.
- O valor virá do `orders.total` persistido e calculado no banco; nunca do carrinho, de um total enviado pelo cliente ou de uma comissão placeholder.
- `LOVABLE_API_KEY` autentica o projeto nos serviços Lovable; `ASAAS_CONNECTION_KEY` autoriza a conexão já vinculada. Ambas ficam somente no servidor que chama o gateway. `ASAAS_WALLET_ID` permanece configuração Sandbox, sem fallback para outra carteira.
- Conferir valor original em centavos, vínculo, ID da cobrança e estado autoritativo do Asaas antes de confirmar. Pagamento confirmado não deve avançar automaticamente o preparo ou a entrega.
- Registrar tentativas duravelmente antes de chamadas externas. Timeout não significa falha: procurar a cobrança por referência antes de repetir, evitando cobrança duplicada.
- Não expor Secrets, identificadores de carteira, corpos integrais de respostas ou dados pessoais em logs. Registrar apenas resultados operacionais sanitizados.
- O cliente não confirma pagamento por conta própria. Retorno à página, botão “já paguei” ou visualização de um QR não são comprovação de pagamento.

## 4. Associação futura entre cobranças e pedidos

O schema atual de `orders` contém `id`, `code`, `customer_id`, `restaurant_id`, `client_request_id`, `total`, `payment_method` e `payment_status`. Não foram encontrados campos Asaas/wallet ou tabelas de pagamentos específicas no schema público consultado.

Proposta para a Etapa 3, ainda não implementada:

1. Criar uma relação privada de tentativas de pagamento vinculada ao `orders.id`, com provedor, ambiente, valor esperado em centavos, ID externo, estado e dados de reconciliação. Não armazenar credenciais.
2. Usar o UUID persistido do pedido como `externalReference` da cobrança, acompanhado do vínculo local à tentativa e ao ambiente. `client_request_id` continua idempotência da criação do pedido, não substitui idempotência financeira.
3. Persistir IDs externos recebidos e consultar por `externalReference` antes de qualquer retry incerto. Impedir duas tentativas simultâneas de criarem cobranças para o mesmo fluxo.
4. Conferir `originalValue ?? value` em centavos, ID, ambiente e vínculo antes da confirmação. Os eventos da conta podem incluir cobranças de outros sistemas; sem correspondência, não atualizar pedidos.
5. Implementar confirmação idempotente, registro transacional de eventos e reconciliação: webhook e consulta do aplicativo convergem para a mesma regra. A recuperação de pagamentos tardios precisará de execução agendada quando autorizada.

Essa associação exige migração futura aprovada. Nenhuma tabela ou coluna foi criada e nenhum pedido foi modificado nesta etapa.

## 5. Supabase e limites de permissão

RLS foi confirmado como habilitado em `orders`, `order_items`, `restaurants`, `profiles` e `user_roles`. As políticas de pedidos permitem leitura do próprio cliente, do restaurante vinculado, do entregador atribuído e do administrador. As atualizações são reservadas aos papéis operacionais correspondentes, com validações adicionais no trigger.

O middleware existente verifica Bearer via `getClaims` e fornece cliente Supabase com a sessão do chamador, sujeito a RLS. O cliente privilegiado existente é server-only. Os grants atuais permitem SELECT e UPDATE a `service_role`; isso confirma capacidade de atualização, mas **não houve teste de escrita**, por restrição desta solicitação.

Importante: `service_role` **bypassa RLS**; não se deve afirmar que ela respeita automaticamente as políticas do usuário. Para operações solicitadas por pessoas, autorizar primeiro com o cliente do chamador. Para confirmação externa, validar o provedor e a cobrança, limitar campos e usar uma operação transacional estreita no banco.

O trigger `guard_order_update` bloqueia alterações financeiras por funcionários e entregadores comuns, mas permite o caminho sem identidade de usuário e o de administrador. Portanto, a proteção do acesso privilegiado dependerá também do handler e da operação de confirmação, não só desse trigger. Não conceder novas permissões ao navegador.

## 6. Estado e requisitos para a Etapa 3

**Pronto para iniciar:** arquitetura, conexão Sandbox, caminho de leitura autenticado e estratégia de acesso ao Supabase.

**A implementar e testar após autorização:** relação privada de pagamentos e eventos; funções autenticadas; dados exigidos pelo Asaas para cobrança (incluindo CPF/CNPJ); validação de elegibilidade; idempotência; consulta Pix; confirmação e reconciliação; testes de propriedade e de escrita controlada. Para Pix, verificar uma chave Pix cadastrada na conta Sandbox antes de prometer geração de QR. Não foi consultada sua existência nesta etapa.

**Antes de receber eventos externos:** publicar o endpoint implementado, configurar o token exclusivo e registrar o webhook pelo caminho seguro autorizado. Não há bloqueio obrigatório de Management API ou Edge Functions para essa arquitetura.

O escopo desta etapa não inclui teste de pagamento, alterações de checkout, pedidos, RLS, split ou produção. A Etapa 3 não foi iniciada.

## Evidências e referências

- Código existente: `src/integrations/supabase/auth-middleware.ts`, `client.server.ts`, `src/features/pedeai/account-context.tsx` (pedido via `place_order_v3`).
- Consultas somente de leitura: catálogo de colunas, RLS, políticas, grants de SELECT/UPDATE e definição de `guard_order_update`.
- Metadados da conexão e teste HTTP do caminho de credenciais do servidor, sem conteúdo sensível.
- [Asaas: referência da API](https://docs.asaas.com/reference).
- [Asaas: webhooks](https://docs.asaas.com/docs/sobre-os-webhooks).
- A investigação da Management API permanece em `ASAAS_STAGE1.md`, agora opcional para a arquitetura escolhida.