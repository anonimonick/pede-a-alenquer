# Asaas — relatório da Etapa 1

## Resultado da verificação

- **CONFIGURADO:** conexão existente do Asaas, vinculada ao projeto, com ambiente Sandbox confirmado nos metadados.
- **CONFIGURADO:** `ASAAS_CONNECTION_KEY` e `LOVABLE_API_KEY`, usados apenas pelo servidor para acessar a conexão segura. Nenhuma segunda integração foi criada; nenhuma API Key foi solicitada novamente.
- **CONFIGURADO:** `ASAAS_WALLET_ID`, salvo de forma criptografada com o valor fornecido pelo responsável. A disponibilidade no ambiente do servidor foi confirmada sem imprimir o conteúdo.
- **APROVADO:** consulta de status da conta pela conexão existente, HTTP 200.
- **APROVADO:** consulta somente de leitura `GET /wallets/` usando as credenciais do aplicativo, HTTP 200. O corpo da resposta não foi exibido ou gravado; não foi feita comparação com o valor configurado.
- **PENDENTE:** confirmação pelo responsável de que a carteira informada corresponde à conta principal **Sandbox**, não à conta de Produção. O sucesso da consulta confirma acesso à API, não essa correspondência.

`ASAAS_WALLET_ID` não substitui `ASAAS_CONNECTION_KEY`: o primeiro identifica a carteira; o segundo permite autenticar a conexão. A configuração fica disponível ao servidor em `process.env["ASAAS_WALLET_ID"]`, dentro de um handler, sem prefixo `VITE_` e sem retorno do conteúdo ao navegador. Não há necessidade de uma API Key direta adicional para esse caminho.

## Supabase e o documento original

O projeto usa TanStack Start e Supabase externo. Não há arquivos de Edge Functions no repositório. A verificação anterior confirmou acesso ao banco, mas não conseguiu listar funções remotas; portanto não se afirma que elas existam ou estejam ausentes.

Os Secrets da conexão e `ASAAS_WALLET_ID` estão no ambiente do servidor do aplicativo. Isso **não confirma nem realiza** a cópia de Secrets para Edge Functions hospedadas no Supabase externo. A preparação atual usa o servidor do aplicativo; não foi criada uma implementação paralela em Edge Functions.

Para considerar concluída a preparação no ambiente já conectado, falta a confirmação da correspondência da carteira principal Sandbox. Se a exigência original de executar no Supabase Edge Functions for mantida, ainda faltam a confirmação das funções remotas, a disponibilidade dos Secrets naquele ambiente e um teste de leitura executado ali. A configuração atual não deve ser apresentada como teste de Edge Functions.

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