export type Numeric = number | string | null;
type Row = { id: string; name: string };
export type Lot = Row & { q: Record<string, Numeric>; p: Record<string, Numeric>; disc: Numeric };
export type CrmRecord = {
  prod: string;
  stage: string;
  occCat: string;
  qty: Numeric;
  amb: string;
  vWs: Numeric;
  vPr: Numeric;
  disc: Numeric;
  refund: Numeric;
  paid: Numeric;
  lot: string;
  forma: string;
};
type SponsorLead = {
  stage: string;
  type: string;
  contr: Numeric;
  recv: Numeric;
  permuta: Numeric;
  neg: Numeric;
  prop: Numeric;
  prob: Numeric;
  costId: string;
  saving: Numeric;
};
type Cost = {
  cat?: string;
  venc?: string;
  id: string;
  tipo: string;
  status: string;
  contr: Numeric;
  orc: Numeric;
  pago: Numeric;
};
export type OccContext = { ambC: number; lotsQ: number; soldWs: number; resvWs: number };
export interface PanelCalculations {
  cats: Row[];
  lots: Lot[];
  prac: { q: Numeric; p: Numeric }[];
  crm: CrmRecord[];
  sp: { quotas: { q: Numeric; tk: Numeric; v: Numeric }[]; leads: SponsorLead[] };
  occ: {
    cats: (Row & {
      kind: string;
      qty: Numeric;
      phys: boolean;
      food: boolean;
      charge: boolean;
      exempt: boolean;
    })[];
    overlap: Numeric;
  };
  meta: {
    physLimit: Numeric;
    foodLimit: Numeric;
    extraCost: Numeric;
    profitGoal: Numeric;
    feeOnSponsor: boolean;
    dateStatus: string;
    dateWs: string;
  };
  ambCfg: { min: Numeric; maxCourt: Numeric };
  amb: (Row & { leads: Numeric })[];
  costs: Cost[];
  cash: { ref: string; type: string; st: string; v: Numeric }[];
  otherRev: { v: Numeric; recv: Numeric }[];
  fees: {
    mode: string;
    total: Numeric;
    src: Record<"ws" | "pr" | "sp" | "ot", { imp: Numeric; tax: Numeric }>;
    methods: { name: string; rate: Numeric }[];
  };
  tasks: { status: string }[];
  mkt: { inv: Numeric; sales: Numeric; rev: Numeric }[];
}
