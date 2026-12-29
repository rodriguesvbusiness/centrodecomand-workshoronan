# Command Center — Workshop Ronan Mendes 2027

Painel de planejamento e gestão do Workshop de Visagismo com Ronan Mendes (Over Barber Academy · RM Group).

Página única em `index.html`, sem build. React, ReactDOM e htm carregam por CDN, e as fontes vêm do Google Fonts.

## Deploy na Vercel

1. Na Vercel, clique em **Add New → Project** e importe este repositório.
2. Em **Framework Preset**, escolha **Other**. Deixe Build Command e Output Directory vazios.
3. Clique em **Deploy**.

## Edição

Tudo é editável na própria página: tarefas, responsáveis, equipe, funções, frentes, estratégia, fases, funis, perguntas do BarberScore, indicadores, listas e valores. Cada quadro Kanban tem um + no topo de cada coluna para criar itens, e a exclusão pede confirmação. Os nomes cadastrados em Gestão de projeto → Equipe aparecem como sugestão em todos os campos de responsável.

O menu lateral também é editável (Editar menu): renomear, reordenar e ocultar módulos. Em Precificação e lotes, as categorias de ingresso viram colunas: dá para criar, renomear e apagar, e o simulador, a visão geral e os indicadores se ajustam.

## Dados

- **Salvar** guarda os dados no navegador de quem está usando (localStorage). Eles não são compartilhados entre pessoas ou dispositivos.
- **Exportar** baixa os dados em JSON ou CSV. **Importar** recarrega um JSON exportado.
- A página tem `noindex`, mas qualquer pessoa com o link consegue abri-la. Ela contém valores internos de cachê, custos e preços. Proteja o acesso na Vercel (Settings → Deployment Protection) se o link for circular.
