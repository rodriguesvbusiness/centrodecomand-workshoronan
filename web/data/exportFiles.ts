import type { PanelState } from "../../src/client";
import type { Metrics } from "../shared/page";
import type { CashFlowFields } from "../shared/cash-flow";
import type { RiskFields } from "../shared/alerts";
type ExportState = CashFlowFields &
  RiskFields & { tasks: object[]; posts: object[]; decisions: object[] };
export type ExportFile = [label: string, filename: string, content: () => string, mime: string];
import { cashFlow } from "../shared/cash-flow";

const CSV = (rows: readonly object[], cols: readonly [string, string][]) =>
  [
    cols.map((c) => c[1]).join(";"),
    ...rows.map((r) =>
      cols
        .map(([k]) => {
          const v: unknown = Reflect.get(r, k);
          return '"' + String(v ?? "").replace(/"/g, '""') + '"';
        })
        .join(";"),
    ),
  ].join("\n");
export function exportFiles(state: PanelState, P: Metrics): ExportFile[] {
  const S = state as PanelState & ExportState;
  const cf = cashFlow(S, P);
  return [
    [
      "Dados completos (JSON)",
      "visagismo-classe-a-2027.json",
      () => JSON.stringify(S, null, 2),
      "application/json",
    ],
    [
      "Orçamento (CSV)",
      "orcamento.csv",
      () =>
        CSV(P.costs, [
          ["cat", "Categoria"],
          ["desc", "Descrição"],
          ["forn", "Fornecedor"],
          ["resp", "Responsável"],
          ["orc", "Orçado"],
          ["contr", "Contratado"],
          ["pago", "Pago"],
          ["saldo", "Saldo"],
          ["venc", "Vencimento"],
          ["forma", "Forma de pagamento"],
          ["status", "Status"],
          ["tipo", "DRE"],
          ["ref", "Referência"],
          ["obs", "Observações"],
        ]),
      "text/csv",
    ],
    [
      "CRM (CSV)",
      "crm.csv",
      () =>
        CSV(S.crm, [
          ["date", "Data"],
          ["name", "Nome"],
          ["contact", "Contato"],
          ["city", "Cidade"],
          ["perfil", "Perfil"],
          ["origem", "Origem"],
          ["amb", "Embaixador"],
          ["prod", "Produto"],
          ["lot", "Lote"],
          ["qty", "Qtd"],
          ["vWs", "Valor workshop"],
          ["vPr", "Valor prático"],
          ["disc", "Desconto"],
          ["paid", "Pago"],
          ["refund", "Estorno"],
          ["forma", "Pagamento"],
          ["stage", "Etapa"],
          ["resp", "Responsável"],
        ]),
      "text/csv",
    ],
    [
      "Patrocinadores (CSV)",
      "patrocinadores.csv",
      () =>
        CSV(S.sp.leads, [
          ["name", "Empresa"],
          ["seg", "Segmento"],
          ["type", "Tipo"],
          ["owner", "Responsável"],
          ["neg", "Negociado"],
          ["contr", "Contratado"],
          ["recv", "Recebido"],
          ["permuta", "Permuta"],
          ["stage", "Etapa"],
          ["prob", "Probabilidade"],
          ["next", "Próxima ação"],
          ["ncontact", "Próximo contato"],
          ["excl", "Exclusividade"],
        ]),
      "text/csv",
    ],
    [
      "Embaixadores (CSV)",
      "embaixadores.csv",
      () =>
        CSV(P.AM.L, [
          ["pos", "Posição"],
          ["name", "Nome"],
          ["unit", "Unidade"],
          ["code", "Cupom"],
          ["sales", "Vendas"],
          ["net", "Receita líquida"],
          ["disc", "Desconto"],
          ["leads", "Leads"],
        ]),
      "text/csv",
    ],
    [
      "Fluxo de caixa (CSV)",
      "fluxo-de-caixa.csv",
      () =>
        CSV(cf.list, [
          ["l", "Mês"],
          ["inP", "Entradas previstas"],
          ["inR", "Entradas realizadas"],
          ["outP", "Saídas previstas"],
          ["outR", "Saídas realizadas"],
          ["bal", "Saldo"],
          ["acc", "Acumulado"],
        ]),
      "text/csv",
    ],
    [
      "Tarefas (CSV)",
      "tarefas.csv",
      () =>
        CSV(S.tasks, [
          ["code", "Código"],
          ["name", "Tarefa"],
          ["pri", "Prioridade"],
          ["fr", "Frente"],
          ["resp", "Responsável"],
          ["due", "Prazo"],
          ["dep", "Dependência"],
          ["status", "Status"],
          ["ent", "Entregável"],
        ]),
      "text/csv",
    ],
    [
      "Calendário editorial (CSV)",
      "calendario.csv",
      () =>
        CSV(S.posts, [
          ["date", "Publicação"],
          ["time", "Hora"],
          ["fmt", "Formato"],
          ["pilar", "Pilar"],
          ["head", "Título"],
          ["etapa", "Funil"],
          ["canal", "Canal"],
          ["resp", "Responsável"],
          ["status", "Status"],
          ["appr", "Aprovação Ronan"],
        ]),
      "text/csv",
    ],
    [
      "Riscos e pendências (CSV)",
      "riscos.csv",
      () =>
        CSV(
          [
            ...S.risks.map((r) => ({ ...r, t: "Risco" })),
            ...S.pend.map((p) => ({
              t: "Pendência",
              name: p.t,
              own: p.resp,
              status: p.status,
              mit: p.notes,
              p: "",
              i: p.crit,
            })),
          ],
          [
            ["t", "Tipo"],
            ["name", "Descrição"],
            ["p", "Probabilidade"],
            ["i", "Impacto ou criticidade"],
            ["own", "Responsável"],
            ["mit", "Mitigação"],
            ["status", "Status"],
          ],
        ),
      "text/csv",
    ],
    [
      "Decisões (CSV)",
      "decisoes.csv",
      () =>
        CSV(S.decisions, [
          ["date", "Data"],
          ["subj", "Assunto"],
          ["prev", "Anterior"],
          ["dec", "Decisão"],
          ["why", "Justificativa"],
          ["resp", "Responsável"],
          ["fin", "Impacto financeiro"],
          ["st", "Status"],
          ["src", "Fonte"],
          ["next", "Próxima ação"],
        ]),
      "text/csv",
    ],
  ];
}
