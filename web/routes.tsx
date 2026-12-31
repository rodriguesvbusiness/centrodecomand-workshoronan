import { lazy } from "react";

export const modules = [
  {
    id: "visao-geral",
    label: "Dashboard executivo",
    Page: lazy(() => import("./pages/Overview")),
  },
  {
    id: "estrategia",
    label: "Planejamento estratégico",
    Page: lazy(() => import("./pages/Strategy")),
  },
  { id: "financeiro", label: "Gestão financeira", Page: lazy(() => import("./pages/Finance")) },
  {
    id: "simulador",
    label: "Simulador de viabilidade",
    Page: lazy(() => import("./pages/Simulator")),
  },
  { id: "caixa", label: "Fluxo de caixa", Page: lazy(() => import("./pages/Cash")) },
  {
    id: "precificacao",
    label: "Ingressos e precificação",
    Page: lazy(() => import("./pages/Pricing")),
  },
  { id: "crm", label: "CRM comercial", Page: lazy(() => import("./pages/CRM")) },
  {
    id: "patrocinadores",
    label: "Patrocinadores",
    Page: lazy(() => import("./pages/Sponsors")),
  },
  {
    id: "embaixadores",
    label: "Embaixadores e ranking",
    Page: lazy(() => import("./pages/Ambassadors")),
  },
  {
    id: "marketing",
    label: "Marketing e tráfego",
    Page: lazy(() => import("./pages/Marketing")),
  },
  {
    id: "calendario",
    label: "Calendário editorial",
    Page: lazy(() => import("./pages/Calendar")),
  },
  { id: "funil", label: "Funil de vendas", Page: lazy(() => import("./pages/Funnel")) },
  { id: "tarefas", label: "Cronograma e tarefas", Page: lazy(() => import("./pages/Tasks")) },
  { id: "operacao", label: "Operação e logística", Page: lazy(() => import("./pages/Ops")) },
  {
    id: "ecossistema",
    label: "Ecossistema e Revenue Architecture",
    Page: lazy(() => import("./pages/Eco")),
  },
  { id: "riscos", label: "Riscos e pendências", Page: lazy(() => import("./pages/Risks")) },
  {
    id: "decisoes",
    label: "Histórico de decisões",
    Page: lazy(() => import("./pages/Decisions")),
  },
  {
    id: "barberscore",
    label: "BarberScore (teste)",
    Page: lazy(() => import("./pages/BarberScore")),
  },
  {
    id: "inteligencia",
    label: "Inteligência de mercado",
    Page: lazy(() => import("./pages/Intel")),
  },
  { id: "indicadores", label: "Indicadores e metas", Page: lazy(() => import("./pages/KPIs")) },
];

export const defaultMenu = () => modules.map(({ id, label }) => ({ id, label, hidden: false }));
