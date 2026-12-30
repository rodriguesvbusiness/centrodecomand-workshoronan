# Plano de implementação do painel compartilhado

O objetivo é permitir que até três pessoas editem o mesmo evento, mantendo a interface, os cálculos e os arquivos JSON e CSV existentes. A solução usa Bun como runtime, gerenciador de pacotes e executor de testes, com MongoDB no Dokploy. Cada usuário terá uma conta individual. A primeira versão considera que os editores autorizados podem ver o painel inteiro, inclusive CRM e financeiro.

## Critérios de implementação para todas as etapas

Priorizar as APIs nativas do Bun, os recursos do Elysia e o driver oficial do MongoDB. Quando esses recursos não cobrirem a necessidade, usar bibliotecas consolidadas e mantidas. Reaproveitar soluções existentes para autenticação, sessões, criptografia, validação e limitação de requisições. Reservar código próprio para as regras do painel e a integração entre os componentes. Na revisão, substituir duplicações e registrar as escolhas e eventuais limitações.

- **Clean Code** · Usar nomes que expressem intenção e separar as responsabilidades de rotas HTTP, regras do painel e persistência.
- **DRY** · Manter uma definição para cada regra compartilhada, como o cálculo de conflitos por revisão. Reutilizar esquemas entre cliente e servidor quando aplicável, mantendo a validação no servidor.
- **KISS** · Usar a solução mais simples que atenda aos critérios de aceite. Criar abstrações apenas para necessidades concretas.
- **DI (injeção de dependências)** · Configurar banco e autenticação na inicialização e fornecê-los explicitamente às rotas e serviços que os utilizam. Preferir parâmetros, fábricas ou recursos do Elysia.

**Revisão** · Conferir também o código já produzido. Demonstrar em teste que é possível montar a aplicação com dependências de teste isoladas sem alterar a lógica de negócio nem depender de estado global mutável.

## 1. Definir o contrato dos dados

Mapear o estado `S`, os identificadores, as referências entre módulos e as migrações de formato. Separar a versão do formato JSON da revisão usada na edição. Preservar a ordem de listas e valores válidos como zero. Criar uma única base inicial por evento, sem recriá-la ao falhar uma leitura.

**Aceite** · Dois navegadores abrem o mesmo evento com os mesmos identificadores e cálculos.

## 2. Adicionar servidor e controle de acesso

Implementar a API com Elysia e TypeScript em modo estrito sobre Bun. Usar TypeScript também para o código novo de sincronização e para os testes, preservando o React existente. Servir a interface e a API na mesma origem. Provisionar contas individuais sem cadastro público ou senhas padrão. Proteger sessões, limitar tentativas de login, validar permissões no servidor e manter credenciais fora do HTML. Restringir a importação integral a administradores.

**Aceite** · Sem sessão, só a tela de login e recursos públicos mínimos ficam disponíveis. O logout invalida a sessão.

## 3. Persistir alterações concorrentes no MongoDB

Enviar apenas alterações em relação à última leitura confirmada. Identificar registros por ID estável no CRM, despesas, caixa e tarefas. Usar operações atômicas com verificação de revisão, incluindo exclusões. Controlar por módulo as estruturas sem identidade própria. Manter histórico recuperável com autor e horário. Evitar depender de transações entre documentos em instância simples.

**Aceite** · Edições independentes sobrevivem em qualquer ordem. Alterar ou apagar o mesmo registro desatualizado produz conflito explícito e preserva o rascunho. Um erro de rede nunca sinaliza sucesso.

## 4. Integrar o painel e trazer os dados existentes

Substituir o salvamento local pela API. Atualizar a tela periodicamente sem interromper a digitação ou apagar mudanças pendentes. Isolar rascunhos por usuário e evento. Manter a exportação completa e as migrações de JSON. Validar no servidor, confirmar substituições e guardar uma cópia anterior recuperável. Antes da migração real, comparar as exportações dos navegadores e escolher uma base consolidada.

**Aceite** · Um JSON do formato atual pode ser importado e exportado novamente sem perder vínculos ou valores. JSON inválido e importação desatualizada não substituem dados.

## 5. Validar e preparar o Dokploy

Cobrir login, permissões, importação, concorrência, exclusões e restauração com dados fictícios. Preparar Dockerfile, configuração de exemplo sem segredos e instruções de implantação. Usar HTTPS, MongoDB privado com volume persistente e backups diários criptografados para S3. Documentar teste de restauração em ambiente separado e retorno à versão anterior.

**Aceite** · Documentar quais verificações foram feitas e quais ainda dependem do ambiente. Publicação, migração de dados reais e provisionamento no Dokploy ficam fora desta implementação local.
