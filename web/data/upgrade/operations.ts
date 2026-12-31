import { uid } from "../../shared/format";

type Operation = {
  id: string;
  g: string;
  t: string;
  resp: string;
  budget: number | null;
  due: string;
  status: string;
  notes: string;
  [key: string]: unknown;
};
type ChecklistItem = { g: string; t: string; done: boolean; [key: string]: unknown };
export function upgradeOperations(d: { ops?: Operation[]; checklist?: ChecklistItem[] }) {
  /* operação e logística */
  if (!d.ops) {
    const G: [string, string[]][] = [
      [
        "Vasto",
        [
          "Contrato",
          "Confirmação de data",
          "Capacidade",
          "Coffee break",
          "Almoço e escopo de alimentação contratado",
          "Staff",
          "Participantes excedentes",
          "Layout",
          "Visibilidade do LED",
          "Circulação",
          "Posicionamento dos patrocinadores",
          "Credenciamento",
          "Backstage",
        ],
      ],
      [
        "Ronan Mendes",
        [
          "Contrato",
          "Direito de uso de imagem",
          "Aprovação de materiais",
          "Passagens aéreas",
          "Hospedagem",
          "Transporte",
          "Alimentação",
          "Agenda",
        ],
      ],
      [
        "Prático",
        [
          "Local",
          "Capacidade",
          "Equipamentos",
          "Materiais",
          "Modelos",
          "Certificados",
          "Credenciamento",
          "Horários",
        ],
      ],
      [
        "Produção",
        [
          "Painel de LED",
          "Identidade visual",
          "Backdrop",
          "Filmagem",
          "Fotografia",
          "Materiais gráficos",
          "Presskits",
          "Uniformes",
          "Sinalização",
          "Certificados",
        ],
      ],
    ];
    d.ops = G.flatMap(([g, it]) =>
      it.map((t) => ({
        id: uid(),
        g,
        t,
        resp: "",
        budget: null,
        due: "",
        status: "Pendente",
        notes: "",
      })),
    );
    const ops = d.ops;
    (d.checklist || []).forEach((x) =>
      ops.push({
        id: uid(),
        g: x.g,
        t: x.t,
        resp: "",
        budget: null,
        due: "",
        status: x.done ? "Concluído" : "Pendente",
        notes: "",
      }),
    );
  }
  delete d.checklist;
}
