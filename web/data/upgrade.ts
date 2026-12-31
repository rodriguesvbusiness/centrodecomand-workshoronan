import { uid } from "../shared/format";
import { upgradeBudget } from "./upgrade/budget";
import { upgradeTickets } from "./upgrade/tickets";
import { upgradeSponsors } from "./upgrade/sponsors";
import { upgradeMarketing } from "./upgrade/marketing";
import { upgradeTasks } from "./upgrade/tasks";
import { upgradeOperations } from "./upgrade/operations";
import { upgradeRisks } from "./upgrade/risks";
import { upgradeDecisions } from "./upgrade/decisions";

/* ---------- migração para o modelo v2 ---------- */
type UpgradeData = Parameters<typeof upgradeBudget>[0] &
  Parameters<typeof upgradeTickets>[0] &
  Parameters<typeof upgradeSponsors>[0] &
  Parameters<typeof upgradeMarketing>[0] &
  Parameters<typeof upgradeTasks>[0] &
  Parameters<typeof upgradeOperations>[0] &
  Parameters<typeof upgradeRisks>[0] &
  Parameters<typeof upgradeDecisions>[0] & {
    meta: {
      name?: string;
      org?: string;
      guest?: string;
      city?: string;
      local?: string;
      dateWs?: string;
      datePr?: string;
      dateStatus?: string;
      dateNote?: string;
      date?: string;
      capacity?: number;
      physLimit?: number;
      foodLimit?: number;
      pracCap?: number;
      extraCost?: number;
      extraStatus?: string;
      varCost?: number;
      profitGoal?: number;
      ronanStatus?: string;
      [key: string]: unknown;
    };
    eco?: object;
    kpis?: {
      id: string;
      g: string;
      k: string;
      goal: number | null;
      real: number | null;
      [key: string]: unknown;
    }[];
    strategy?: {
      products?: { name: string; sub?: string; [key: string]: unknown }[];
      [key: string]: unknown;
    };
    hist?: object;
    v?: number;
  };
function upgrade2(d: UpgradeData) {
  const prev: string[] = [];
  const oldCats = (d.cats || []).map((c) => c.name);
  const M = d.meta;
  if (!M.name || M.name === "Workshop Ronan Mendes 2027") M.name = "Visagismo Classe A 2027";
  Object.assign(M, {
    org: M.org || "Over Barber Academy",
    guest: M.guest || "Ronan Mendes",
    city: M.city || "Fortaleza — Ceará",
    local: !M.local || M.local === "Vasto, Fortaleza" ? "Vasto Fortaleza" : M.local,
  });
  if (M.dateWs == null) {
    M.dateWs = M.date || "2027-04-05";
    M.datePr = "2027-04-06";
    M.dateStatus = "Pendente de validação";
    M.dateNote =
      "Última reunião: workshop 05/04/2027 e prático 06/04/2027. A ficha de contratação indicava 04/04/2027.";
  }
  delete M.date;
  M.capacity = M.capacity || 100;
  M.physLimit = M.physLimit ?? M.capacity;
  M.foodLimit = M.foodLimit ?? 100;
  M.pracCap = M.pracCap ?? 12;
  M.extraCost = M.extraCost ?? 350;
  M.extraStatus = M.extraStatus || "Pendente de validação";
  M.varCost = M.varCost ?? 0;
  M.profitGoal = M.profitGoal ?? 30000;
  M.ronanStatus = M.ronanStatus || "Formalização pendente";
  upgradeBudget(d, prev);
  upgradeTickets(d);
  upgradeSponsors(d, prev);
  upgradeMarketing(d, prev);
  upgradeTasks(d);
  upgradeOperations(d);
  upgradeRisks(d);
  upgradeDecisions(d, prev);
  /* ecossistema */
  d.eco = d.eco || {
    brands: (
      [
        [
          "Over Barber",
          "Autoridade institucional, distribuição, rede de profissionais e relacionamento.",
        ],
        ["Over Barber Academy", "Aquisição de alunos, educação, posicionamento e comunidade."],
        [
          "Falcon Men's Care",
          "Experimentação de produtos, relacionamento com profissionais e oportunidades B2B.",
        ],
        ["BarbSuite", "Tecnologia, relacionamento comercial e aquisição de clientes."],
        ["BarberScore", "Diagnóstico, inteligência de mercado e qualificação de profissionais."],
        ["Classe A", "Plataforma de eventos e imersões premium."],
      ] satisfies [string, string][]
    ).map(([name, role]) => ({ id: uid(), name, role })),
    logic: [
      "Ronan Mendes fortalece o Classe A",
      "O Classe A fortalece a Academy",
      "A Academy fortalece todo o ecossistema",
    ],
    opps: [],
  };
  /* indicadores */
  d.kpis = (d.kpis || []).filter(
    (k) => !oldCats.some((c) => k.k === "Vendas " + c) || k.k === "Vendas prático",
  );
  if (!d.kpis.some((k) => k.k === "Ingressos vendidos"))
    d.kpis.push({ id: uid(), g: "Comercial", k: "Ingressos vendidos", goal: null, real: null });
  /* estratégia: produtos Prata/Ouro */
  if (d.strategy && d.strategy.products)
    d.strategy.products.forEach((p) => {
      if (/Prata/.test(p.name)) {
        p.name = "Workshop Visagismo Classe A";
        p.sub = "Categoria única com lotes progressivos";
      } else if (/Ouro/.test(p.name)) {
        p.name = "Workshop — benefícios antigos do Ouro";
        p.sub = "Categoria descontinuada: revise ou apague";
      }
    });
  d.hist = d.hist || {};
  d.v = 2;
  return d;
}
export { upgrade2 };
