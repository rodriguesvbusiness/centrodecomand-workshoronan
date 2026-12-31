# Command Center colaborativo

Painel de planejamento do Visagismo Classe A. O servidor usa Bun, Elysia, MongoDB standalone e Better Auth. O painel e a API compartilham a origem. As bibliotecas da interface são servidas localmente.

## Situação da implementação

O painel usa um evento compartilhado. Todos os usuários autenticados podem ler e editar inclusive o CRM e o financeiro. Inicialização, importação integral e restauração de revisões exigem um administrador. O Vite compila o frontend React e o Elysia entrega o painel após o login.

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

Defina `BASE_URL` com a origem da aplicação e `ADMIN_EMAILS` com os e-mails dos administradores separados por vírgula. Para um MongoDB externo, configure `MONGO_URL` e `MONGO_DATABASE` diretamente e dispense o Compose local.

```sh
bun install --frozen-lockfile
bun run build
bun run start
```

O terminal mostra a conexão com o MongoDB, a porta, o tempo de inicialização e o endereço de acesso. Cada requisição ao painel e à API registra o método, a rota e o status HTTP, com duração quando disponível. O registro não inclui o corpo, os cookies ou os parâmetros de consulta.

### Frontend

As 20 telas usam React com TypeScript e o Vite faz o build. O React Router carrega cada tela sob demanda. O menu e as rotas usam o mesmo catálogo em `web/routes.tsx`. Os endereços antigos como `#financeiro` continuam funcionando. As abas também têm links próprios, como `#/financeiro?aba=DRE+gerencial`.

Os rascunhos preservam edições pendentes ao navegar entre telas. O cliente `src/client.ts` usa `fetch` com a sessão da mesma origem. O Elysia mantém o login, o primeiro acesso em `/setup` e a API em `/api`.

Durante o desenvolvimento, mantenha `bun run start` em um terminal e execute `bun run dev` em outro. O Vite recompila os arquivos em `dist/` quando o frontend muda. Atualize a página no endereço do Elysia para ver o resultado. Reinicie o servidor quando alterar o backend.

### Atualização por tela

Ao entrar em uma tela, o navegador solicita os campos definidos em `src/panel-views.ts` pelo endpoint `GET /api/panel/views/:route`. Trocar de aba dentro da mesma tela mantém os dados em memória. Ao salvar, o cliente envia as diferenças e recebe apenas a projeção da tela. A exportação usa o documento completo sob demanda.

| Atualização | Telas |
| --- | --- |
| Automática por SSE | CRM, Financeiro, Patrocinadores e Tarefas |
| Ao entrar e pelo botão Atualizar | Visão geral, Simulador, Caixa, Precificação, Embaixadores, Marketing, Funil, Operação, Ecossistema, Riscos, Inteligência e Indicadores |
| Ao entrar | Estratégia, Calendário, Decisões e BarberScore |

Nas telas colaborativas, `/api/panel/events` envia a revisão e os nomes dos grupos alterados. O navegador preserva campos em edição e rascunhos. Salve ou resolva as alterações pendentes antes de atualizar manualmente.

### Primeiro acesso

1. Abra o link do terminal. Com o banco local sem usuários, a página inicial redireciona para [http://localhost:3000/setup](http://localhost:3000/setup). Use o endereço exato de `BASE_URL` se você o alterou.
2. Confira o primeiro e-mail de `ADMIN_EMAILS`, que aparece preenchido no acesso local. Para alterá-lo antes de criar a conta, ajuste o `.env` e reinicie o servidor.
3. Informe seu nome, escolha uma senha de 12 a 128 caracteres e confirme. Ao clicar em **Criar conta e entrar**, o painel inicia a sessão e cria a base do evento. A senha de login é pessoal. O `BETTER_AUTH_SECRET` fica apenas no servidor.

Quando já existe uma conta, `/setup` retorna à página inicial e a API de configuração fica bloqueada. Para adicionar as outras pessoas, use `bun run user:create` com um objeto JSON contendo `name`, `email` e `password` na entrada padrão, sem registrar a senha no histórico do terminal. O provisionamento aceita até três contas.

**Primeira instalação em domínio externo.** Configure uma origem HTTPS e defina `SETUP_TOKEN` temporariamente nos segredos do servidor. Gere um valor próprio de 32 a 256 caracteres com o mesmo comando aleatório usado para as senhas do MongoDB. Em `/setup`, informe o primeiro e-mail de `ADMIN_EMAILS` e esse código, além do nome e da senha. Remova `SETUP_TOKEN` após o cadastro. Se preferir manter a configuração externa desativada, provisione a primeira conta administrativa pelo terminal.

Cada navegador mantém seu rascunho por usuário e evento. O servidor compara a revisão e as alterações por registro quando há identificadores. Alterações no mesmo registro, ou em um módulo substituído por inteiro, geram conflito e mantêm o rascunho. Não apague o armazenamento do navegador enquanto houver alterações pendentes. O botão Exportar continua produzindo JSON e CSV. Compare os JSONs dos navegadores e escolha uma base consolidada antes de uma futura migração.

## Testes

```sh
bun test
bun run typecheck
```

Para executar a suíte completa, instale o Chromium com `bunx playwright install chromium`, execute `bun run build` e defina `TEST_MONGO_URL` para um MongoDB descartável em loopback. Os testes de integração criam e removem bases de nomes aleatórios. Sem essa variável, somente os testes unitários são executados.

A suíte usa dados fictícios. Duas sessões Chromium independentes verificam login, edições simultâneas em despesas, lucro diário, conflito, recuperação de rascunho e logout. Também verifica a navegação pelos 20 módulos, o fluxo de importação v1 e v2, exportação JSON, rejeição de arquivos inválidos e restauração de revisões. Um arquivo histórico real pode conter variações ausentes das amostras.

Em caso de conflito, exporte o rascunho antes de descartar alterações. Recarregue o painel, descarte o rascunho local somente com a cópia salva e reaplique os campos necessários sobre a versão atual. Trate o arquivo exportado como confidencial.

## Dokploy, backup e recuperação

Execute uma única instância da aplicação para que todas as sessões compartilhem o mesmo canal de eventos. Configure o proxy para transmitir `/api/panel/events` sem acumular a resposta em buffer. O servidor envia um comentário SSE a cada 25 segundos para manter a conexão aberta. Esse sinal não consulta o MongoDB.

A imagem é construída pelo `Dockerfile`. Use a porta interna 3000 por padrão. Antes de publicar, valide os arquivos reais em ambiente isolado e confira quem deve ter acesso ao evento. No Dokploy, forneça variáveis como segredos, publique a aplicação apenas por HTTPS, configure `BASE_URL` com a origem HTTPS exata e mantenha o MongoDB em rede privada com autenticação e volume persistente. Não exponha a porta do banco. Configure backups diários criptografados para S3 com retenção e credenciais restritas. Monitore falhas e teste a restauração periodicamente em ambiente separado. O histórico de versões fica junto do documento do painel e não substitui backup externo. Ele retém até 100 revisões e é reduzido por tamanho BSON, mantendo ao menos a revisão atual e a anterior. Revisões removidas deixam de estar disponíveis para restauração e rascunhos baseados nelas geram conflito.

Para recuperar uma revisão, um administrador autenticado pode consultar `GET /api/history` e enviar `POST /api/restore` com JSON `{"revision": REVISAO_ATUAL, "target": REVISAO_DESEJADA}` e o cabeçalho `Origin` da aplicação. Uma restauração cria nova revisão e é recusada se a base tiver mudado. Preserve um backup antes da operação. Para voltar à versão anterior da aplicação, restaure a imagem anterior e, se necessário, restaure um backup compatível do banco em ambiente separado antes de trocar o serviço. Nenhum recurso do Dokploy é criado por este repositório.
