# Asaas — relatório da Etapa 1

> Atualização da decisão: o responsável escolheu manter Asaas no servidor TanStack e Supabase externo para autenticação e dados. A investigação de Edge Functions abaixo é histórico e deixou de ser requisito obrigatório; a validação atual está em `ASAAS_STAGE2.md`.

## Resultado da verificação

- **CONFIGURADO:** conexão existente do Asaas, vinculada ao projeto, com ambiente Sandbox confirmado nos metadados.
- **CONFIGURADO:** `ASAAS_CONNECTION_KEY` e `LOVABLE_API_KEY`, usados apenas pelo servidor para acessar a conexão segura. Nenhuma segunda integração foi criada; nenhuma API Key foi solicitada novamente.
- **CONFIGURADO:** `ASAAS_WALLET_ID`, salvo de forma criptografada com o valor fornecido pelo responsável. A disponibilidade no ambiente do servidor foi confirmada sem imprimir o conteúdo.
- **APROVADO:** consulta de status da conta pela conexão existente, HTTP 200.
- **APROVADO:** consulta somente de leitura `GET /wallets/` usando as credenciais do aplicativo, HTTP 200. O corpo da resposta não foi exibido ou gravado; não foi feita comparação com o valor configurado.
- **CONFIRMADO PELO RESPONSÁVEL:** a carteira principal já salva pertence ao **Sandbox**, não à Produção. Manter o valor e a conexão existentes; não solicitar outra carteira. Essa confirmação não equivale a uma comparação automática com a API.

`ASAAS_WALLET_ID` não substitui `ASAAS_CONNECTION_KEY`: o primeiro identifica a carteira; o segundo permite autenticar a conexão. A configuração fica disponível ao servidor em `process.env["ASAAS_WALLET_ID"]`, dentro de um handler, sem prefixo `VITE_` e sem retorno do conteúdo ao navegador. Não há necessidade de uma API Key direta adicional para esse caminho.

## Supabase e o documento original

### Investigação do acesso de gerenciamento — 31/12/2026

- Projeto externo confirmado em `supabase/config.toml`: `yztnshlrxjmrkgounhhe`. A ferramenta de leitura do Supabase executou uma consulta somente de leitura com sucesso. Há integração de banco utilizável; isso não estabelece autorização da CLI para a Management API.
- Reproduzidas as duas listagens da CLI: ambas encerraram com código 1 e mensagem de token de acesso não fornecido, orientando `supabase login` ou `SUPABASE_ACCESS_TOKEN`. Essa variável não está configurada na sessão. A falha ocorre antes de obter o inventário remoto; não é evidência de função ausente, de token expirado ou de falha do Asaas.
- A Management API exige PAT ou OAuth de gerenciamento. A chave de serviço do banco, a sessão de usuário do aplicativo e as credenciais Lovable/Asaas não substituem essa autorização. A integração Lovable oferece ferramentas para trabalhar com Supabase, mas a documentação não confirma exportação automática do OAuth para a CLI nem uma ferramenta disponível de inventário remoto nesta sessão.
- A listagem de conexões padrão mostra apenas a conexão Asaas já vinculada. A integração de banco Supabase é distinta dessa lista; não concluir que está desconectada por não aparecer nela.

### Instruções para resolver o acesso sem compartilhar tokens

1. Em Lovable, verificar **More → Supabase** para confirmar o projeto conectado. Se o vínculo da organização estiver expirado, um proprietário ou administrador do workspace deve acessar **Conectores → Supabase → Manage Connected Organizations** e reautorizar a mesma organização. Não desconectar o projeto nem criar um novo. Essa ação não garante autenticação da CLI do sandbox.
2. Para inspeção imediata, usar o painel do projeto Supabase existente: **Edge Functions** para nomes, situação e código; configurações de Secrets das funções para conferir apenas nomes, sem divulgar valores ou digests.
3. Se preferir CLI, autenticar a CLI no próprio computador com `supabase login`, seguindo o fluxo seguro fora do chat. Usar acesso limitado ao projeto existente. As listagens precisam de `edge_functions:read` e `secrets:read` no OAuth; para PAT granular, `edge_functions_read` e `edge_functions_secrets_read`. Não conceder escrita para esta auditoria e não encaminhar a saída integral de Secrets ao chat.
4. O login local resolve a CLI local, não a sessão de investigação do Lovable. Para esta sessão continuar, é necessário acesso de gerenciamento por integração autorizada que ofereça o inventário, ou informações sanitizadas obtidas pelo responsável no painel. Não cadastrar PAT administrativo como credencial de runtime do aplicativo apenas para contornar a falha.

### Arquitetura existente e disponibilização da conexão Asaas

`LOVABLE_API_KEY` autentica o projeto nos serviços Lovable; `ASAAS_CONNECTION_KEY` seleciona e autoriza a conexão Asaas existente. O mecanismo verificado exige ambas no servidor que faz a chamada ao gateway. Elas não dão acesso à Management API do Supabase e não são necessárias a toda Edge Function: só seriam necessárias no runtime externo se ele chamasse esse gateway diretamente.

O caminho já existente mantém essas credenciais no servidor TanStack do aplicativo, com Supabase externo para dados e autenticação. Assim, a integração pode continuar nessa arquitetura sem copiá-las para Edge Functions ou abrir outra conexão. A exigência específica de execução em Edge Functions permanece uma pendência separada.

Não foi encontrado na documentação um mecanismo confirmado de provisionamento automático da conexão gerenciada no Supabase externo. Não orientar extração ou cópia manual de Secrets gerenciados. Se execução direta nas Edge Functions for mantida como requisito, primeiro confirmar um mecanismo autorizado de provisionamento da mesma conexão e, só então, conferir nomes e executar teste sanitizado. Um caminho mediado pelo servidor do aplicativo é uma alternativa futura, com autenticação entre serviços e validação do chamador, mas exigiria autorização e implementação próprias; nada foi criado nesta investigação.

O projeto usa TanStack Start e Supabase externo. Não há arquivos de Edge Functions no repositório. A verificação anterior confirmou acesso ao banco, mas não conseguiu listar funções remotas; portanto não se afirma que elas existam ou estejam ausentes.

Os Secrets da conexão e `ASAAS_WALLET_ID` estão no ambiente do servidor do aplicativo. Isso **não confirma nem realiza** a cópia de Secrets para Edge Functions hospedadas no Supabase externo. A preparação atual usa o servidor do aplicativo; não foi criada uma implementação paralela em Edge Functions.

### Verificação exclusiva das Edge Functions

- A inspeção atual não encontrou arquivos de Edge Functions no repositório nem chamadas a `functions.invoke` ou `functions/v1` no código de `src`. O arquivo `supabase/config.toml` contém apenas a referência do projeto. Isso não prova ausência de funções implantadas remotamente.
- Foram tentados os comandos de leitura `supabase functions list` e `supabase secrets list` para o projeto externo, com saída capturada e sem imprimir valores, digests ou identificadores. Ambos falharam por indisponibilidade da autenticação de gerenciamento. Portanto, o inventário remoto de funções e de nomes de Secrets **não foi obtido**. Não foi executada nenhuma função desconhecida.
- A listagem de Secrets do aplicativo confirma os nomes `ASAAS_CONNECTION_KEY`, `LOVABLE_API_KEY` e `ASAAS_WALLET_ID`. Os metadados da conexão existente confirmam Sandbox e vínculo com o aplicativo. Essa listagem não consulta os Secrets do Supabase externo.
- Não foi possível verificar código, autenticação, acesso às credenciais ou comunicação Asaas a partir de uma Edge Function existente. Não há teste aprovado de Edge Functions nesta etapa.

### Secrets necessários se uma função existente usar a conexão

O caminho já documentado para a conexão requer `ASAAS_CONNECTION_KEY` e `LOVABLE_API_KEY` no runtime que faz a chamada. Uma função que também precise da carteira principal requer `ASAAS_WALLET_ID`. Para uma consulta apenas de status, a carteira não é necessária.

Esses nomes precisam ser conferidos no ambiente de Edge Functions do Supabase externo. **Não está confirmado se estão presentes ou ausentes ali.** Não solicitar uma nova API Key do Asaas nem criar uma segunda conexão. Valores gerenciados não podem ser revelados ou copiados por este relatório; a disponibilidade de um mecanismo autorizado para provisionar a mesma conexão no runtime externo precisa ser verificada antes de qualquer configuração. Nenhum Secret foi criado, alterado ou sincronizado nesta solicitação.

### Pendências exatas para concluir a Etapa 1 com Edge Functions

1. Obter o inventário remoto pelo painel do Supabase externo ou por uma sessão de gerenciamento autorizada; identificar nomes, situação e código das funções existentes. Não inserir tokens de gerenciamento no chat.
2. Conferir os nomes dos Secrets externos e como a função selecionada acessa a conexão existente. Se faltarem, definir e executar um provisionamento seguro autorizado, sem recriar a integração nem expor valores.
3. Executar, a partir de uma função existente cujo código tenha sido revisado, uma consulta somente de leitura ao Asaas Sandbox. A função deve verificar seu chamador e retornar apenas resultado sanitizado; não registrar identificadores, credenciais ou o corpo integral da resposta.

**Conclusão:** a confirmação da carteira Sandbox está resolvida. A Etapa 1 permanece pendente exclusivamente da verificação do ambiente remoto de Edge Functions acima. Não se presume que uma função precise ser criada; primeiro é necessário conhecer as existentes. Nenhuma mudança de checkout, pedidos, banco ou implantação foi feita.

## Carteiras individuais dos restaurantes — proposta futura, não implementada

A inspeção do schema público não encontrou tabelas ou colunas Asaas/wallet. A tabela `restaurants` já existe e permite leitura pública dos restaurantes ativos. Por isso, não se recomenda colocar identificadores financeiros em uma coluna que seja devolvida junto com o cadastro público.

Após autorização de uma etapa futura, usar uma relação privada, por exemplo `restaurant_payment_accounts`, associada por `restaurant_id` a `restaurants.id`, sem duplicar o restaurante:

- `provider`: Asaas;
- `environment`: Sandbox ou Produção, explicitamente separados;
- `wallet_id`: identificador real confirmado, nunca inventado;
- `provider_account_id`: referência da conta no provedor, se necessária ao fluxo escolhido;
- situação e data de verificação, com histórico de alterações administrativas.

Permitir uma associação por restaurante, provedor e ambiente. A carteira principal permanece configuração do servidor e não deve ser usada como substituta de uma carteira individual ausente. Não armazenar API Keys, tokens ou credenciais nessa tabela.

### Cadastro e confirmação

O administrador autorizado deve registrar apenas identificadores confirmados para o restaurante correto. Nunca aceitar a alteração livre da carteira por clientes ou integrantes da equipe: isso poderia redirecionar recebimentos futuros. Verificar a origem e titularidade conforme o modelo de contas escolhido; a conexão principal não deve ser presumida capaz de consultar qualquer conta independente de restaurante. `GET /wallets/` identifica a carteira da conta autenticada, não descobre todas as carteiras de terceiros.

### Recuperação segura

Uma função de servidor autenticada deve buscar a associação pelo `restaurant_id` real e pelo ambiente configurado. Os dados não devem entrar no catálogo público, no carrinho ou em parâmetros fornecidos pelo navegador. Se a associação estiver ausente ou não verificada, o futuro fluxo financeiro deverá interromper a operação com uma mensagem de configuração pendente, sem escolher outra carteira automaticamente.

Criar políticas de acesso específicas quando essa estrutura for autorizada: clientes e visitantes sem acesso; alterações apenas por administradores autorizados no servidor; eventual consulta pelo proprietário limitada à própria associação e somente se necessária. Separar Sandbox e Produção em toda busca. Auditar mudanças sem registrar credenciais.

Nenhuma tabela, política ou função para esse modelo foi criada nesta etapa.

## Preservação e limites

Não foram criadas cobranças, pagamentos, clientes, Pix, split ou webhooks. Checkout, pedidos, valores, tabelas e RLS não foram alterados. Não foi iniciada a Etapa 2. Os testes desta solicitação foram de configuração e comunicação somente de leitura; não houve teste de pagamento ou de envio por Edge Functions.

O aplicativo publicado receberá a configuração na próxima publicação; o servidor de prévia já possui a variável. Não é necessário publicar para os testes de leitura realizados aqui.

## Referência

[Asaas: Recuperar WalletId](https://docs.asaas.com/reference/recuperar-walletid) — `GET /wallets/`, consulta da carteira da conta autenticada, com permissão `ACCOUNT_INFO:READ`.

[Supabase: variáveis de ambiente das Edge Functions](https://supabase.com/docs/guides/functions/secrets) — configuração de Secrets no runtime das funções e leitura via `Deno.env.get`, independentemente do ambiente do aplicativo.

[Supabase: autenticação da Management API](https://supabase.com/docs/reference/api/introduction) e [PATs com escopo limitado](https://supabase.com/docs/guides/platform/personal-access-tokens).

[Supabase: listar funções](https://supabase.com/docs/reference/api/v1-list-all-functions) e [listar Secrets](https://supabase.com/docs/reference/api/v1-list-all-secrets) — permissões de leitura de gerenciamento.

[Lovable: integração Supabase externa](https://docs.lovable.dev/integrations/supabase) — conexão da organização e gerenciamento pelo painel externo.