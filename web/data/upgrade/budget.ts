import { brl } from "../../shared/format";
import { N } from "../../../src/calculations";

type Amount = number | string | null;
type Cost = {
  id: string;
  cat: string;
  prov?: Amount;
  neg?: Amount;
  pago?: Amount;
  status?: string;
  note?: string;
  orc?: Amount;
  [key: string]: unknown;
};
export function upgradeBudget(d: { costs?: Cost[] }, prev: string[]) {
  /* orçamento de referência */
  const NB: [string, string, string, string, number, string, string, string][] = [
    [
      "ronan",
      "Ronan Mendes — workshop + prático",
      "Cachê do pacote workshop + prático",
      "Equipe de Ronan Mendes",
      27500,
      "Negociado — formalização pendente",
      "Custo fixo",
      "Pacote workshop + prático. Não somar ao workshop avulso.",
    ],
    [
      "vasto",
      "Vasto Fortaleza",
      "Espaço, estrutura e alimentação contratada",
      "Vasto Fortaleza",
      25000,
      "Valor negociado confirmado",
      "Custo fixo",
      "Sinal e vencimentos no dia 4 em discussão: cadastrar parcelas no fluxo de caixa quando definidas.",
    ],
    [
      "led",
      "Painel de LED",
      "Aluguel do painel de LED",
      "",
      2000,
      "Valor informado",
      "Despesa operacional",
      "",
    ],
    [
      "aereo",
      "Passagens aéreas — duas pessoas",
      "Ida e volta de Ronan e acompanhante",
      "",
      3000,
      "Estimativa",
      "Despesa operacional",
      "",
    ],
    [
      "hosp",
      "Hospedagem — três diárias, quarto duplo",
      "",
      "",
      2400,
      "Estimativa",
      "Despesa operacional",
      "",
    ],
    [
      "transp",
      "Transporte e alimentação da equipe convidada",
      "",
      "",
      1200,
      "Estimativa",
      "Despesa operacional",
      "",
    ],
    [
      "trafego",
      "Tráfego pago",
      "Captação e remarketing de janeiro a março",
      "",
      3900,
      "Proposto",
      "Despesa comercial",
      "Plano de mídia em Marketing e tráfego.",
    ],
    [
      "prod",
      "Produção e materiais",
      "Identidade, impressos, backdrop e materiais",
      "",
      3000,
      "Estimativa",
      "Despesa operacional",
      "",
    ],
    [
      "pratico",
      "Estrutura do prático",
      "Local, equipamentos e materiais da imersão",
      "",
      3000,
      "Estimativa",
      "Despesa operacional",
      "Local em validação: auditório do Fortaleza.",
    ],
    [
      "conting",
      "Reserva de contingência",
      "",
      "",
      5000,
      "Planejado",
      "Despesa operacional",
      "Usar somente com aprovação da diretoria.",
    ],
  ];
  const oc = d.costs || [],
    byId = Object.fromEntries(oc.map((c) => [c.id, c]));
  if (byId.espaco && !byId.pratico) byId.pratico = byId.espaco;
  const touched = (c: Cost | undefined) =>
    c && ((c.pago != null && c.pago !== "") || (c.neg != null && c.neg !== ""));
  if (!oc.some((c) => "orc" in c)) {
    d.costs = NB.map(([id, cat, desc, forn, orc, status, tipo, obs]) => {
      const o = byId[id];
      if (o && N(o.prov) !== orc) prev.push(cat + ": " + brl(N(o.prov)) + " → " + brl(orc));
      return {
        id,
        cat,
        desc,
        forn,
        resp: "",
        orc,
        contr: o && o.neg != null && o.neg !== "" ? o.neg : null,
        pago: o ? o.pago : null,
        venc: "",
        forma: "",
        status:
          o && touched(o) && ["Contratado", "Pago"].includes(o.status ?? "") ? o.status : status,
        obs: [
          obs,
          o &&
          o.note &&
          o.note !== obs &&
          !/^(Orçamento-base|Valor informado|Pacote workshop)/.test(o.note)
            ? o.note
            : "",
        ]
          .filter(Boolean)
          .join(" "),
        ref: "",
        tipo,
      };
    });
    oc.filter((c) => !NB.some((n) => n[0] === c.id) && !(c.id === "espaco")).forEach((c) => {
      if (touched(c))
        d.costs!.push({
          id: c.id,
          cat: c.cat,
          desc: "",
          forn: "",
          resp: "",
          orc: N(c.prov),
          contr: c.neg,
          pago: c.pago,
          venc: "",
          forma: "",
          status: "Estimativa",
          obs: "Mantido da versão anterior.",
          ref: "",
          tipo: "Despesa operacional",
        });
    });
  }
}
