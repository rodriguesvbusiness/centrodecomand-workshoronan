# Command Center colaborativo

Painel de planejamento do Visagismo Classe A. O servidor usa Bun, Elysia, MongoDB standalone e Better Auth. O painel e a API compartilham a origem. As bibliotecas da interface são servidas localmente.

## Situação da implementação

O painel usa um evento compartilhado. Todos os usuários autenticados podem ler e editar inclusive o CRM e o financeiro. Inicialização, exportação, importação integral e restauração de revisões exigem um administrador. O Vite compila o frontend React e o Elysia entrega o painel após o login.

O MongoDB guarda o evento em um documento. O cliente envia as diferenças e a revisão de origem. O servidor reúne as mudanças em registros distintos e grava de forma atômica se a revisão ainda for a esperada. Listas reordenadas, conjuntos sem IDs e objetos aninhados, como patrocínios, podem gerar conflito no módulo inteiro. O servidor calcula o lucro do dia no primeiro salvamento e quando mudam os dados financeiros, usando a data de Fortaleza. Restaurar ou importar conserva os valores históricos do arquivo ou da revisão.

Antes de migrar dados reais, exporte os arquivos de cada navegador na origem antiga e preserve cópias separadas. Defina uma versão consolidada e confira os totais de caixa, vendas e despesas em um banco de teste. O importador v1 mantém as regras antigas de conversão de vendas para o CRM e de atualização dos lotes e do orçamento de referência. O formato v2 passa por validação de estrutura e vínculos antes da substituição.

## Ambiente local

### MongoDB com Docker Compose

O Compose local executa apenas o MongoDB 7. A aplicação Bun roda no host. Use Docker com Compose v2 ou superior e execute os comandos na raiz do projeto.

1. Se ainda não existir um `.env`, copie `.env.example` para `.env`. Preserve as configurações existentes.
2. Na primeira configuração, preencha `MONGO_ROOT_PASSWORD` e `MONGO_APP_PASSWORD` com valores aleatórios diferentes. Gere cada um com `bun -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` em um terminal privado. Mantenha `MONGO_DATABASE` e `MONGO_APP_PASSWORD` antes de `MONGO_URL` para o Bun expandir as variáveis. Nunca compartilhe o arquivo `.env`.
3. Inicie o banco e confira se o serviço ficou saudável.

```sh
docker compose up -d --wait mongo
docker compose ps
```

A porta fica em `127.0.0.1:27017`. O script `docker/mongo-init.js` cria a conta `painel` com acesso de leitura e escrita apenas ao banco indicado por `MONGO_DATABASE`. A aplicação usa essa conta. As credenciais administrativas servem para inicializar o banco.

Use `docker compose stop mongo` para pausar ou `docker compose down` para remover o contêiner mantendo o volume `mongo_data`. O parâmetro `-v` remove também os dados. A inicialização só roda com o volume vazio. Alterar as senhas no `.env` depois disso exige atualizá-las também no MongoDB. Para testes automatizados, use uma instância descartável independente, pois a suíte cria bancos de nomes aleatórios.

### Aplicação Bun

Na primeira configuração, gere o `BETTER_AUTH_SECRET` com o próprio Bun em um terminal privado.

```sh
bun -e "console.log('BETTER_AUTH_SECRET=' + crypto.getRandomValues(new Uint8Array(32)).toHex())"
```

Substitua a linha vazia `BETTER_AUTH_SECRET=` no `.env` pela linha gerada. Mantenha o mesmo segredo entre reinicializações e use um valor diferente para cada ambiente.

Defina `BASE_URL` com a origem da aplicação e `ADMIN_EMAILS` com o e-mail do primeiro administrador. Para um MongoDB externo, configure `MONGO_URL` e `MONGO_DATABASE` diretamente e dispense o Compose local.

```sh
bun install --frozen-lockfile
bun run dev
```

Com o MongoDB ativo, escolha um único comando para iniciar o painel em [http://localhost:3100](http://localhost:3100).

- `bun run dev` compila o frontend, inicia o Elysia e acompanha alterações. Atualize a página após o Vite recompilar o frontend. O Bun reinicia o servidor quando o backend muda.
- `bun run start` faz um novo build e inicia o servidor sem acompanhar alterações. A imagem Docker já contém o build e executa `bun index.ts` na porta interna 3000.

Encerre o comando com Ctrl+C antes de trocar de modo. Abra a origem exata de `BASE_URL` para o login funcionar. Se a porta local estiver em uso, altere `PORT` e a porta em `BASE_URL` no `.env` e reinicie o processo. Rascunhos locais ficam vinculados à origem em que foram salvos.

O terminal mostra a conexão com o MongoDB, a porta, o tempo de inicialização e o endereço de acesso. Cada requisição ao painel e à API registra o método, a rota e o status HTTP, com duração quando disponível. O registro não inclui o corpo, os cookies ou os parâmetros de consulta.

### Frontend

As 20 telas usam React com TypeScript e o Vite faz o build. O React Router carrega cada tela sob demanda. O menu e as rotas usam o mesmo catálogo em `web/routes.tsx`. Os endereços antigos como `#financeiro` continuam funcionando. As abas também têm links próprios, como `#/financeiro?aba=DRE+gerencial`.

Os rascunhos preservam edições pendentes ao navegar entre telas. O cliente `src/client.ts` usa `fetch` com a sessão da mesma origem. O Elysia mantém o login, o primeiro acesso em `/setup` e a API em `/api`.

### Atualização por tela

Ao entrar em uma tela, o navegador solicita os campos definidos em `src/panel-views.ts` pelo endpoint `GET /api/panel/views/:route`. Trocar de aba dentro da mesma tela mantém os dados em memória. Ao salvar, o cliente envia as diferenças e recebe apenas a projeção da tela. A exportação usa o documento completo sob demanda.

| Atualização | Telas |
| --- | --- |
| Automática por SSE | CRM, Financeiro, Patrocinadores e Tarefas |
| Ao entrar e pelo botão Atualizar | Visão geral, Simulador, Caixa, Precificação, Embaixadores, Marketing, Funil, Operação, Ecossistema, Riscos, Inteligência e Indicadores |
| Ao entrar | Estratégia, Calendário, Decisões e BarberScore |

Nas telas colaborativas, `/api/panel/events` envia a revisão e os nomes dos grupos alterados. O navegador preserva campos em edição e rascunhos. Salve ou resolva as alterações pendentes antes de atualizar manualmente.

### Primeiro acesso

1. Abra o link do terminal. Com o banco local sem usuários, a página inicial redireciona para [http://localhost:3100/setup](http://localhost:3100/setup). Use o endereço exato de `BASE_URL` se você o alterou.
2. Confira o primeiro e-mail de `ADMIN_EMAILS`, que aparece preenchido no acesso local. Para alterá-lo antes de criar a conta, ajuste o `.env` e reinicie o servidor.
3. Informe seu nome, escolha uma senha de 12 a 128 caracteres e confirme. Ao clicar em **Criar conta e entrar**, o painel inicia a sessão. O evento continua vazio até a primeira importação. A senha de login é pessoal. O `BETTER_AUTH_SECRET` fica apenas no servidor.
4. Na tela **Seu painel está vazio**, clique em **Importar JSON**, selecione o arquivo exportado da aplicação anterior e confirme. Apenas um administrador pode fazer essa carga. Se cancelar ou se a validação falhar, o evento permanece vazio. Os demais usuários podem clicar em **Atualizar** após a importação.

O arquivo v2 é gravado como revisão inicial, sem dados de exemplo. Arquivos v1 usam a conversão legada, que completa campos ausentes e atualiza lotes e orçamento de referência. Se duas importações iniciais coincidirem, apenas a primeira será gravada. Para substituir uma base existente, use **Configurações → Exportar/Importar** e depois **Importar JSON**. Essa operação mantém a versão anterior no histórico.

Quando já existe uma conta, `/setup` retorna à página inicial e a API de configuração fica bloqueada.

### Cadastro de usuários

Como administrador, abra **Configurações → Usuários**, informe nome, e-mail e senha temporária de 12 a 128 caracteres, confirme a senha e clique em **Cadastrar usuário**. A opção também fica disponível antes de importar o evento. Novas contas recebem o perfil **Editor**. O cadastro mantém a sessão atual.

No primeiro login, a pessoa precisa confirmar a senha temporária e definir uma senha pessoal diferente em **Atualize sua senha**. Até concluir a troca, ela só pode atualizar a senha ou sair. A troca encerra as sessões anteriores e abre o painel. Essa regra abrange novas contas criadas pela interface ou pelo terminal. Contas existentes e a senha pessoal definida em `/setup` permanecem válidas.

Na lista de usuários, escolha **Administrador** ou **Editor** ao lado da conta e confirme. Para mudar o perfil do único administrador, promova outra conta primeiro. As permissões valem na próxima requisição. Se outra pessoa mudou seu perfil, recarregue a página para atualizar o menu.

Apenas administradores podem listar e cadastrar usuários, alterar perfis ou abrir **Exportar/Importar**. As contas e permissões ficam no MongoDB, separadas da equipe das tarefas e do JSON do evento. Inclua as coleções `user`, `account` e `panelAccess` no backup do banco.

Na primeira atualização de uma instalação existente, mantenha em `ADMIN_EMAILS` os e-mails dos administradores atuais separados por vírgulas. O servidor migra apenas contas cadastradas e exige que pelo menos uma delas esteja na lista. Após a migração ou o primeiro cadastro, mudar a variável não altera os perfis.

O comando `bun run user:create` continua disponível. Ele recebe um objeto JSON com `name`, `email` e `password` pela entrada padrão e usa as mesmas regras de cadastro. Para a primeira conta, use o primeiro e-mail de `ADMIN_EMAILS`.

**Primeira instalação em domínio externo.** Configure uma origem HTTPS e defina `SETUP_TOKEN` temporariamente nos segredos do servidor. Gere um valor próprio de 32 a 256 caracteres com o mesmo comando aleatório usado para as senhas do MongoDB. Em `/setup`, informe o primeiro e-mail de `ADMIN_EMAILS` e esse código, além do nome e da senha. Remova `SETUP_TOKEN` após o cadastro. Se preferir manter a configuração externa desativada, provisione a primeira conta administrativa pelo terminal.

Cada navegador mantém seu rascunho por usuário e evento. O servidor compara a revisão e as alterações por registro quando há identificadores. Alterações no mesmo registro, ou em um módulo substituído por inteiro, geram conflito e mantêm o rascunho. Não apague o armazenamento do navegador enquanto houver alterações pendentes. Somente administradores têm acesso a **Exportar/Importar** e à leitura integral do painel por `GET /api/panel`. Compare os JSONs dos navegadores e escolha uma base consolidada antes de uma futura migração.

## Testes

```sh
bun test
bun run typecheck
```

Para executar a suíte completa, instale o Chromium com `bunx playwright install chromium`, execute `bun run build` e defina `TEST_MONGO_URL` para um MongoDB descartável em loopback. Os testes de integração criam e removem bases de nomes aleatórios. Sem essa variável, somente os testes unitários são executados.

A suíte usa dados fictícios. Duas sessões Chromium independentes verificam login, edições simultâneas em despesas, lucro diário, conflito, recuperação de rascunho e logout. Também verifica a navegação pelos 20 módulos, o fluxo de importação v1 e v2, exportação JSON, rejeição de arquivos inválidos e restauração de revisões. Um arquivo histórico real pode conter variações ausentes das amostras.

Em caso de conflito, anote os campos alterados antes de descartar o rascunho. Administradores também podem exportar uma cópia. Recarregue o painel e reaplique os campos necessários sobre a versão atual. Trate o arquivo exportado como confidencial.

## Produção com GitHub Actions e Dokploy

O [workflow de produção](.github/workflows/deploy.yml) instala as dependências com Bun, verifica os tipos, compila o frontend e executa os testes com MongoDB descartável e Chromium. A publicação usa o `GITHUB_TOKEN` com permissão de escrita em pacotes.

| Origem | Tags publicadas em `ghcr.io/rodriguesvbusiness/centrodecomand-workshoronan` | Dokploy |
| --- | --- | --- |
| Push ou execução manual na `main` | `latest` e `sha-<commit completo>` | Disparo opcional após a publicação |
| Tag `vX.Y.Z` | `X.Y.Z`, `vX.Y.Z` e `sha-<commit completo>` | Sem disparo automático |
| Execução manual em outra branch | Apenas validações, sem imagem | Sem disparo automático |

### Primeiro deploy

1. Publique a imagem pela `main` ou por uma tag de versão. Para um pacote privado, configure o registro `ghcr.io` no Dokploy com um usuário que tenha acesso ao pacote e um token com `read:packages`.
2. Use [docker-compose.production.yaml](docker-compose.production.yaml) no Dokploy. O arquivo pode ser colado diretamente e usa `configs.content` do Docker Compose. Apenas o serviço `app` participa da rede externa `dokploy-network`. Aponte o domínio HTTPS para `app` na porta interna `3000`.
3. Preencha **Environment** com base em [.env.production.example](.env.production.example). Use o domínio em `BASE_URL` e coloque o primeiro administrador no início de `ADMIN_EMAILS`. Gere um valor diferente para cada senha do MongoDB, para `BETTER_AUTH_SECRET` e para o código temporário `SETUP_TOKEN` com o comando abaixo. Use valores hexadecimais nas senhas, pois o Compose constrói a URI do banco.
4. Execute o deploy e abra `/setup` para criar o primeiro administrador. Remova `SETUP_TOKEN` e reaplique a configuração. Mantenha os demais segredos estáveis.
5. Se o painel estiver vazio, use **Importar JSON** conforme a seção [Primeiro acesso](#primeiro-acesso).

```sh
bun -e "console.log(crypto.getRandomValues(new Uint8Array(32)).toHex())"
```

O MongoDB inicializa o usuário `painel` com acesso de leitura e escrita ao banco selecionado quando o volume está vazio. O volume `centrodecomand_workshoronan_prod_mongo_data` é exclusivo de produção. Alterar as variáveis de senha depois da inicialização exige atualizar as credenciais correspondentes no banco. Preserve esse volume ao atualizar a imagem.

### Atualizações e rollback

Para disparar o deploy após publicar `latest`, desligue o **Auto Deploy** do Dokploy e configure os três secrets do GitHub Actions, `DOKPLOY_URL` (origem HTTPS), `DOKPLOY_API_KEY` e `DOKPLOY_COMPOSE_ID`. Se os três estiverem ausentes, o workflow só publica a imagem. Uma configuração parcial falha na etapa de deploy.

Por padrão o Compose baixa `latest`. Para fixar uma versão ou voltar à anterior, defina `PAINEL_IMAGE_TAG` como `vX.Y.Z` ou `sha-<commit completo>` e faça redeploy. Volte para `latest` para acompanhar a `main`.

### Backup e recuperação

Execute uma única instância da aplicação para que todas as sessões compartilhem o mesmo canal de eventos. Configure o proxy para transmitir `/api/panel/events` sem acumular a resposta em buffer. O servidor envia um comentário SSE a cada 25 segundos para manter a conexão aberta. Esse sinal não consulta o MongoDB.

Antes de publicar, valide os arquivos reais em ambiente isolado e confira quem deve ter acesso ao evento. No Dokploy, forneça variáveis como segredos, publique a aplicação apenas por HTTPS, configure `BASE_URL` com a origem HTTPS exata e mantenha o MongoDB em rede privada com autenticação e volume persistente. Não exponha a porta do banco. Configure backups diários criptografados para S3 com retenção e credenciais restritas. Monitore falhas e teste a restauração periodicamente em ambiente separado. O histórico de versões fica junto do documento do painel e não substitui backup externo. Ele retém até 100 revisões e é reduzido por tamanho BSON, mantendo ao menos a revisão atual e a anterior. Revisões removidas deixam de estar disponíveis para restauração e rascunhos baseados nelas geram conflito.

Para recuperar uma revisão, um administrador autenticado pode consultar `GET /api/history` e enviar `POST /api/restore` com JSON `{"revision": REVISAO_ATUAL, "target": REVISAO_DESEJADA}` e o cabeçalho `Origin` da aplicação. Uma restauração cria nova revisão e é recusada se a base tiver mudado. Preserve um backup antes da operação. Para voltar à versão anterior da aplicação, restaure a imagem anterior e, se necessário, restaure um backup compatível do banco em ambiente separado antes de trocar o serviço.
