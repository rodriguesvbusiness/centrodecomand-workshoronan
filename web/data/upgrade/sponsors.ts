import { brl, uid } from "../../shared/format";
import { N } from "../../../src/calculations";
import { SPOLD, PAYM } from "../../shared/options";

type Amount = number | string | null;
type Lead = {
  stage: string;
  type: string;
  contr?: Amount;
  neg?: Amount;
  prop?: Amount;
  excl?: string;
  seg?: string;
  ben?: string;
  permuta?: Amount;
  ncontact?: string;
  due?: string;
  [key: string]: unknown;
};
type Quota = {
  id: string;
  name: string;
  q: number;
  v: number;
  tk?: number;
  ben?: string;
  [key: string]: unknown;
};
type SponsorData = {
  sp: {
    model?: string;
    quotas?: Quota[];
    goal?: Amount;
    alt?: Quota[];
    territories?: string[];
    leads: Lead[];
    [key: string]: unknown;
  };
  spProfiles?: string[];
  amb?: object[];
  ambCfg?: object;
  fees: { src?: object; total?: Amount; [key: string]: unknown };
  otherRev?: object[];
  sim?: { limit?: Amount; [key: string]: unknown };
  scens?: object[];
};
export function upgradeSponsors(d: SponsorData, prev: string[]) {
  /* patrocínio */
  if (!d.sp.model) {
    if (d.sp.quotas)
      prev.push(
        "Cotas anteriores: " +
          d.sp.quotas.map((q) => q.q + "× " + q.name + " " + brl(N(q.v))).join(", ") +
          " (meta " +
          brl(N(d.sp.goal)) +
          ")",
      );
    d.sp.quotas = [
      {
        id: uid(),
        name: "Patrocinador oficial",
        q: 7,
        v: 2000,
        tk: 1,
        ben: "Exclusividade por categoria\nUm ingresso do workshop\nSem acesso ao prático\nExposição de marca em LED, backdrop e materiais\nAtivação presencial sujeita à disponibilidade física\nEstande por conta do patrocinador, quando aplicável",
      },
    ];
    d.sp.model = "Proposto";
    d.sp.alt = [
      { id: uid(), name: "Patrocinador master", q: 1, v: 6000, tk: 1 },
      { id: uid(), name: "Patrocinador oficial", q: 6, v: 3000, tk: 1 },
    ];
    d.sp.territories = [
      "Cosméticos e cuidados masculinos (Falcon Men's Care)",
      "Software de gestão e agendamento para barbearias (BarbSuite)",
    ];
    d.sp.leads.forEach((l) => {
      l.stage = SPOLD[l.stage] || l.stage;
      l.type = l.type === "Permuta" ? "Permuta" : "Dinheiro";
      if (l.contr == null) l.contr = l.stage === "Fechado" ? (l.neg ?? l.prop) : null;
      l.excl = l.excl || l.seg || "";
      l.ben = l.ben || "";
      l.permuta = l.permuta ?? null;
      l.ncontact = l.ncontact || l.due || "";
    });
  }
  delete d.sp.goal;
  d.spProfiles = [
    "Distribuidores de produtos profissionais",
    "Importadores de máquinas",
    "Marcas de tesouras e acessórios",
    "Mobiliário profissional",
    "Moda masculina",
    "Serviços financeiros para empreendedores",
    "Fornecedores estratégicos da Over Barber",
  ].concat(
    (d.spProfiles || []).filter(
      (x) =>
        x &&
        !/Cosméticos|Máquinas e equipamentos|Distribuidores|Móveis|Instituições financeiras/.test(
          x,
        ),
    ),
  );
  /* embaixadores */
  d.amb = d.amb || [];
  d.ambCfg = d.ambCfg || {
    min: 5,
    disc: 50,
    discType: "Fixo (R$)",
    maxCourt: 10,
    elig: "Venda confirmada de ingresso do workshop com o código do embaixador.",
    rules:
      "Ao vender 5 ingressos elegíveis, o barbeiro conquista acesso ao workshop. Não inclui vagas do prático.",
    status: "Pendente de validação",
  };
  /* taxas */
  if (!d.fees.src) {
    d.fees = {
      mode: "consolidado",
      total: N(d.fees.total) || 8,
      validated: false,
      src: {
        ws: { imp: 0, tax: 0 },
        pr: { imp: 0, tax: 0 },
        sp: { imp: 0, tax: 0 },
        ot: { imp: 0, tax: 0 },
      },
      methods: PAYM.map((n) => ({ id: uid(), name: n, rate: null })),
    };
  }
  d.otherRev = d.otherRev || [];
  /* simulador */
  if (!d.sim || d.sim.limit == null) {
    d.sim = {
      preset: "lotacao",
      tickets: 100,
      limit: 100,
      ticket: 550,
      prac: 12,
      pPrac: 2000,
      nSp: 7,
      quota: 2000,
      tk: 1,
      disc: 0,
      court: 0,
      staff: 15,
      extraCost: 350,
      traffic: 3900,
      fixed: 72100,
      varPer: 0,
      fee: 8,
      goal: 30000,
    };
  }
  d.scens = d.scens || [];
}
