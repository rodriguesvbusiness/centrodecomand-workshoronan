import { iso, uid } from "../../shared/format";
import { today, N } from "../../../src/calculations";

type Amount = number | string | null;
type Category = { id: string; name: string; [key: string]: unknown };
type Lot = {
  id: string;
  name: string;
  q?: Record<string, Amount>;
  p?: Record<string, Amount>;
  disc?: Amount;
  status?: string;
  open?: string;
  close?: string;
  turn?: string;
  crit?: string;
  [key: string]: unknown;
};
type Sale = {
  cat?: string;
  status?: string;
  qty?: Amount;
  price?: Amount;
  date?: string;
  buyer?: string;
  channel?: string;
  lot?: string;
  [key: string]: unknown;
};
type TicketData = {
  cats?: Category[];
  lots: Lot[];
  sales?: Sale[];
  prac?: object[];
  vastoAlt?: object;
  _legacyLots?: string;
  pracInfo?: object;
  crm?: object[];
  occ?: object;
};
export function upgradeTickets(d: TicketData) {
  /* ingressos: categoria única e lotes progressivos */
  const legacy = !d.cats || d.cats.some((c) => c.id === "prata" || c.id === "ouro");
  if (legacy) {
    const oldLots = (d.lots || [])
      .map(
        (l) =>
          l.name +
          " (" +
          Object.entries(l.q || {})
            .map(([k, v]) => v + " " + k)
            .join(", ") +
          ")",
      )
      .join("; ");
    d.cats = [{ id: "ingresso", name: "Ingresso" }];
    d.lots = (
      [
        ["Pré-venda via barbeiros", 10, 450, "Vendas com código de embaixador"],
        ["1º lote", 20, 500, "Esgotar a quantidade ou chegar à data de encerramento"],
        ["2º lote", 20, 550, "Esgotar a quantidade ou chegar à data de encerramento"],
        ["3º lote", 18, 600, "Esgotar a quantidade ou chegar à data de encerramento"],
        ["4º lote", 10, 650, "Últimas vagas"],
      ] satisfies [string, number, number, string][]
    ).map(([name, q, p, crit], i) => ({
      id: uid(),
      name,
      q: { ingresso: q },
      p: { ingresso: p },
      disc: 0,
      open: i === 0 ? "2027-01-04" : "",
      close: "",
      status: "Planejado",
      crit,
    }));
    d.prac = [{ id: uid(), name: "Turma única", q: 12, p: 2000, turn: "" }];
    d.vastoAlt = { sem: null, almoco: null, on: false, cat: "ingresso" };
    d._legacyLots = oldLots;
  }
  d.lots.forEach((l) => {
    if (l.disc == null) l.disc = 0;
    if (l.status == null) l.status = "Planejado";
    if (l.open == null) l.open = "";
    if (l.close == null) l.close = l.turn || "";
    if (l.crit == null) l.crit = "";
  });
  d.pracInfo = d.pracInfo || {
    local: "Auditório do Fortaleza (em validação)",
    food: "Alimentação dos participantes não contemplada inicialmente",
    court: "Sem cortesias para barbeiros ou patrocinadores",
    second: "Segunda turma só com validação da demanda e renegociação contratual",
  };
  /* CRM a partir das vendas antigas */
  if (!d.crm) {
    d.crm = (d.sales || []).map((s) => {
      const pr = s.cat === "Prático",
        st =
          s.status === "Pago"
            ? "Venda confirmada"
            : s.status === "Reservado"
              ? "Pagamento pendente"
              : "Cancelado",
        q = N(s.qty) || 1;
      return {
        id: uid(),
        date: s.date || iso(today()),
        name: s.buyer || "Venda migrada",
        contact: "",
        city: "",
        perfil: "",
        origem: s.channel || "",
        amb: "",
        prod: pr ? "Prático" : "Workshop",
        lot: pr ? "" : s.lot || "",
        qty: q,
        vWs: pr ? 0 : N(s.price),
        vPr: pr ? N(s.price) : 0,
        disc: 0,
        paid: s.status === "Pago" ? q * N(s.price) : 0,
        refund: 0,
        forma: "",
        stage: st,
        next: "",
        resp: "",
        due: "",
        occCat: "",
        bsId: "",
        notes:
          "Migrado do registro de vendas anterior" + (s.cat && !pr ? " (" + s.cat + ")" : "") + ".",
      };
    });
  }
  delete d.sales;
  /* ocupação */
  d.occ = d.occ || {
    overlap: 0,
    cats: (
      [
        [
          "pay",
          "Ingressos pagantes",
          "pay",
          0,
          "Automático: lotes planejados ou vendas, o que for maior.",
        ],
        [
          "dir",
          "Diretoria",
          "manual",
          0,
          "Equipe e apoio somam 15 pessoas no cenário de referência.",
        ],
        [
          "staff",
          "Staff operacional",
          "manual",
          15,
          "Inclui equipe e apoio. Confirmar se conta no limite contratado.",
        ],
        [
          "sp",
          "Patrocinadores",
          "sp",
          0,
          "Automático: cotas do modelo × ingressos por patrocinador.",
        ],
        [
          "amb",
          "Barbeiros contemplados",
          "amb",
          0,
          "Automático: embaixadores que atingiram a meta.",
        ],
        [
          "guest",
          "Palestrante e equipe",
          "manual",
          0,
          "Confirmar se Ronan e equipe contam no limite.",
        ],
        ["conv", "Convidados", "manual", 0, ""],
        ["out", "Outros", "manual", 0, ""],
      ] satisfies [string, string, string, number, string][]
    ).map(([id, name, kind, qty, note]) => ({
      id,
      name,
      kind,
      qty,
      phys: true,
      food: true,
      charge: true,
      exempt: false,
      note,
    })),
  };
}
