import { withIds } from "./withIds";

export function seedEvent() {
  return {
    v: 1,
    meta: {
      name: "Workshop Ronan Mendes 2027",
      date: "",
      status: "Planejamento",
      local: "Vasto, Fortaleza",
      capacity: 100,
      profitGoal: 30000,
      feeOnSponsor: true,
    },
    lots: withIds([
      { name: "Lançamento", pq: 20, pp: 449, oq: 5, op: 599, turn: "" },
      { name: "Segundo lote", pq: 30, pp: 499, oq: 10, op: 649, turn: "" },
      { name: "Último lote", pq: 30, pp: 549, oq: 5, op: 699, turn: "" },
    ]),
    prac: withIds([
      { name: "Primeiro lote", q: 4, p: 2600, turn: "" },
      { name: "Segundo lote", q: 8, p: 2900, turn: "" },
    ]),
    costs: (
      [
        [
          "ronan",
          "Ronan Mendes — workshop + prático",
          27500,
          "Em negociação",
          "Pacote workshop + prático. Não somar ao workshop avulso de R$ 12.000.",
        ],
        [
          "vasto",
          "Vasto — orçamento completo com almoço",
          25000,
          "Pendente de validação",
          "Orçamento-base com almoço.",
        ],
        [
          "led",
          "Aluguel de painel de LED",
          2000,
          "Confirmado",
          "Valor informado pelo contratante do planejamento.",
        ],
        ["aereo", "Passagens aéreas (2 pessoas)", 3000, "Premissa", ""],
        ["hosp", "Hospedagem (2 pessoas, 3 noites)", 2400, "Premissa", ""],
        ["transp", "Transporte local e alimentação da equipe convidada", 1200, "Premissa", ""],
        ["trafego", "Tráfego pago (3 meses)", 6000, "Premissa", ""],
        ["prod", "Produção e operação", 3000, "Premissa", ""],
        ["espaco", "Espaço para imersão prática", 3000, "Premissa", ""],
        ["conting", "Reserva de contingência", 5000, "Premissa", ""],
      ] satisfies [string, string, number, string, string][]
    ).map(([id, cat, prov, status, note]) => ({
      id,
      cat,
      prov,
      neg: null,
      status,
      pago: null,
      note,
    })),
    fees: { mode: "consolidado", total: 8, checkout: 0, parcel: 0, trib: 0, com: 0, out: 0 },
    vastoAlt: { sem: null, almoco: null, on: false },
    sim: {
      preset: "base",
      tickets: 100,
      ouro: 20,
      pPrata: null,
      pOuro: null,
      prac: 12,
      pPrac: null,
      sponsor: 32000,
      extra: 0,
    },
    sales: [],
    cash: [],
  };
}
