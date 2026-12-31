import { uid } from "../../shared/format";

export function seedResearch() {
  return {
    bs: {
      kpis: (
        [
          ["Testes iniciados", null],
          ["Testes concluídos", 500],
          ["Taxa de conclusão (%)", null],
          ["Leads cadastrados", null],
          ["CPL (R$)", 12],
          ["Conversão para workshop (%)", 10],
          ["Conversão para prático (%)", null],
          ["Pontuação média geral", null],
        ] satisfies [string, number | null][]
      ).map(([k, goal]) => ({ id: uid(), k, goal, real: null })),
      profile: "",
    },
    intel: (
      [
        [
          "Pesquisa de mercado",
          [
            "Barbearias em Fortaleza (estimativa)",
            "Profissionais em Fortaleza (estimativa)",
            "Ticket médio dos serviços",
            "Preços de eventos concorrentes",
            "Escolas profissionalizantes",
            "Tendências do mercado",
            "Interesse em visagismo",
          ],
        ],
        [
          "Pesquisa com o público",
          [
            "Faixa etária",
            "Tempo de profissão",
            "Faixa de renda",
            "Número médio de clientes",
            "Proprietário ou autônomo",
            "Investimento anual em capacitação",
            "Gasto mensal com produtos profissionais",
            "Marcas preferidas",
            "Interesse em participar",
            "Disposição a pagar",
            "Interesse no prático",
            "Objeções de compra",
          ],
        ],
        [
          "Dados do ecossistema",
          [
            "Unidades",
            "Franqueados",
            "Profissionais da rede",
            "Clientes ativos",
            "Atendimentos mensais",
            "Audiência digital",
            "Alcance",
            "Alunos formados",
            "Histórico de eventos",
            "Satisfação dos alunos",
          ],
        ],
      ] satisfies [string, string[]][]
    ).flatMap(([g, ks]) =>
      ks.map((k) => ({ id: uid(), g, k, val: "", src: "", upd: "", resp: "", st: "Não coletado" })),
    ),
    interviews: { goal: 150, done: null },
  };
}
