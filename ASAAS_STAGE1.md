# Asaas — relatório da Etapa 1

## Resultado da verificação

- **CONFIGURADO:** conexão existente do Asaas, vinculada ao projeto, com ambiente Sandbox confirmado nos metadados.
- **CONFIGURADO:** `ASAAS_CONNECTION_KEY` e `LOVABLE_API_KEY`, usados apenas pelo servidor para acessar a conexão segura. Nenhuma segunda integração foi criada; nenhuma API Key foi solicitada novamente.
- **CONFIGURADO:** `ASAAS_WALLET_ID`, salvo de forma criptografada com o valor fornecido pelo responsável. A disponibilidade no ambiente do servidor foi confirmada sem imprimir o conteúdo.
- **APROVADO:** consulta de status da conta pela conexão existente, HTTP 200.
- **APROVADO:** consulta somente de leitura `GET /wallets/` usando as credenciais do aplicativo, HTTP 200. O corpo da resposta não foi exibido ou gravado; não foi feita comparação com o valor configurado.
- **CONFIRMADO PELO RESPONSÁVEL:** a carteira principal já salva pertence ao **Sandbox**, não à Produção. Manter o valor e a conexão existentes; não solicitar outra carteira. Essa confirmação não equivale a uma comparação automática com a API.

`ASAAS_WALLET_ID` não substitui `ASAAS_CONNECTION_KEY`: o primeiro identifica a carteira; o segundo permite autenticar a conexão. A configuração fica disponível ao servidor em `process.env["ASAAS_WALLET_ID"]`, dentro de um handler, sem prefixo `VITE_` e sem retorno do conteúdo ao navegador. Não há necessidade de uma API Key direta adicional para esse caminho.

## Supabase e o documento original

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