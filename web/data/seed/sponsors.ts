import { uid } from "../../shared/format";

export function seedSponsors() {
  const leads = (
    [
      ["Wahl", "Máquinas e equipamentos"],
      ["BaBylissPRO", "Máquinas e equipamentos"],
      ["Andis", "Máquinas e equipamentos"],
      ["JRL", "Máquinas e equipamentos"],
      ["Kemei", "Máquinas e equipamentos"],
      ["Armazém do Barbeiro", "Distribuidor"],
      ["Cosbel", "Distribuidor"],
      ["Agra Distribuidora", "Distribuidor"],
      ["Central do Barbeiro", "Distribuidor"],
      ["Alô Barbeiro Profissional", "Distribuidor"],
      ["Dompel", "Móveis e cadeiras"],
      ["Ferrante", "Móveis e cadeiras"],
      ["WebCadeiras", "Móveis e cadeiras"],
      ["Stone", "Meios de pagamento"],
      ["Sicredi", "Instituição financeira"],
      ["Sicoob", "Instituição financeira"],
      ["PagBank", "Meios de pagamento"],
      ["Cielo", "Meios de pagamento"],
    ] satisfies [string, string][]
  ).map(([name, seg]) => ({
    id: uid(),
    name,
    seg,
    owner: "Comercial",
    contact: "",
    quota: "",
    prop: null,
    neg: null,
    recv: null,
    stage: "Mapeado",
    prob: null,
    next: "Qualificar o contato",
    due: "",
    notes: "",
    type: "Financeiro",
    costId: "",
    saving: null,
  }));
  return {
    sp: {
      goal: 32000,
      quotas: [
        {
          id: uid(),
          name: "Master",
          q: 1,
          v: 12000,
          ben: "Maior protagonismo de marca\nPossibilidade de exclusividade por categoria\nExposição no palco\nEspaço de ativação\nConteúdos colaborativos\nParticipação nas comunicações\nRelacionamento comercial com a Academy",
        },
        {
          id: uid(),
          name: "Premium",
          q: 2,
          v: 7000,
          ben: "Exposição de marca\nAtivação comercial\nParticipação em materiais do evento\nConteúdos colaborativos\nPossibilidade de demonstração de produtos",
        },
        {
          id: uid(),
          name: "Partner",
          q: 2,
          v: 3000,
          ben: "Exposição institucional\nPresença em materiais\nPossibilidade de distribuição de brindes\nParticipação nas comunicações",
        },
      ],
      leads,
    },
  };
}
