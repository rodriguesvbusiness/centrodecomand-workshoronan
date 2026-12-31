import { uid } from "../../shared/format";

type Task = {
  id: string;
  pri: string;
  due?: string;
  desc?: string;
  sprint?: string;
  [key: string]: unknown;
};
export function upgradeTasks(d: { tasks: Task[] }) {
  /* tarefas */
  const pmap: Record<string, string> = { Alta: "P1", Média: "P2", Baixa: "P3" };
  d.tasks.forEach((t) => {
    const priority = pmap[t.pri];
    if (priority) t.pri = priority;
    if (t.due == null) t.due = "";
    if (t.desc == null) t.desc = "";
    if (t.sprint == null) t.sprint = "";
  });
  if (!d.tasks.some((t) => t.sprint === "Sprint inicial")) {
    (
      [
        [
          "Formalizar contrato de Ronan",
          "2026-12-29",
          "Roberto e Ricardo",
          "Contratação de Ronan",
          "P0",
          "Contrato assinado",
          "",
        ],
        [
          "Validar datas oficiais",
          "2026-12-29",
          "Roberto",
          "Estratégia e governança",
          "P0",
          "Datas confirmadas por escrito",
          "",
        ],
        [
          "Confirmar ocupação e excedentes do Vasto",
          "2026-12-29",
          "Roberto",
          "Negociação com o Vasto",
          "P0",
          "Limite, staff e custo por excedente confirmados",
          "",
        ],
        [
          "Testar checkout e cupons",
          "2026-12-30",
          "Ramon",
          "BarberScore e tecnologia",
          "P0",
          "Compra-teste aprovada com cupom",
          "",
        ],
        [
          "Produzir teaser e roteiro",
          "2026-12-30",
          "Victor, Gian e Ricardo",
          "Marketing",
          "P1",
          "Teaser aprovado",
          "",
        ],
        [
          "Validar materiais com a equipe de Ronan",
          "2026-12-31",
          "Equipe de comunicação",
          "Marketing",
          "P0",
          "Aprovação por escrito",
          "Formalizar contrato de Ronan",
        ],
        [
          "Anúncio oficial",
          "2026-12-31",
          "Academy",
          "Marketing",
          "P0",
          "Anúncio publicado às 19h",
          "Validar materiais com a equipe de Ronan; Formalizar contrato de Ronan",
        ],
        [
          "Finalizar proposta de patrocínio",
          "2027-01-03",
          "Victor",
          "Patrocínios",
          "P1",
          "Proposta comercial",
          "",
        ],
        [
          "Iniciar prospecção de patrocinadores",
          "2027-01-04",
          "Ricardo, Júnior e Roberto",
          "Patrocínios",
          "P1",
          "Primeiros contatos registrados no CRM",
          "Finalizar proposta de patrocínio",
        ],
        [
          "Iniciar tráfego",
          "2027-01-04",
          "Gian",
          "Marketing",
          "P1",
          "Campanhas no ar",
          "Testar checkout e cupons",
        ],
        [
          "Revisão inicial de performance",
          "2027-01-11",
          "Diretoria",
          "Estratégia e governança",
          "P1",
          "Relatório da primeira semana",
          "Iniciar tráfego",
        ],
        [
          "Confirmar local do prático",
          "",
          "Júnior",
          "Operação do prático",
          "P1",
          "Local confirmado",
          "",
        ],
      ] satisfies [string, string, string, string, string, string, string][]
    ).forEach(([name, due, resp, fr, pri, ent, dep], i) =>
      d.tasks.push({
        id: uid(),
        code: "S" + String(i + 1).padStart(2, "0"),
        name,
        fr,
        resp,
        pri,
        dm: null,
        due,
        status: "Planejado",
        dep,
        ent,
        ind: "",
        obs: "Planejamento inicial, não é entrega realizada.",
        desc: "",
        sprint: "Sprint inicial",
      }),
    );
  }
}
