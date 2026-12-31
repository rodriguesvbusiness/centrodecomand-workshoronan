import { uid } from "../../shared/format";

export function seedBarberScore() {
  const DIMS: [keyof typeof REC, string[]][] = [
    [
      "Interesse e clareza",
      [
        "Tenho clareza sobre onde quero chegar na profissão nos próximos dois anos.",
        "Busco aprender algo novo sobre a profissão todo mês.",
      ],
    ],
    [
      "Base técnica",
      [
        "Domino os fundamentos de corte com máquina e tesoura.",
        "Consigo explicar ao cliente por que um corte combina com ele.",
      ],
    ],
    [
      "Prática",
      [
        "Atendo com regularidade e resultado consistente.",
        "Faço acabamentos sem precisar refazer.",
      ],
    ],
    [
      "Postura profissional",
      [
        "Mantenho bancada organizada e biossegurança em todo atendimento.",
        "Faço uma consulta antes de começar o atendimento.",
      ],
    ],
    [
      "Visão de mercado",
      [
        "Sei quanto vale meu serviço e cobro por isso.",
        "Uso as redes sociais para atrair clientes.",
      ],
    ],
  ];
  const VIS = [
    "Analiso o formato do rosto antes de sugerir um corte.",
    "Adapto corte e barba ao estilo de vida do cliente.",
  ];
  const REC = {
    "Interesse e clareza": "Comunidade da Academy e conteúdos de carreira",
    "Base técnica": "Workshop de visagismo com Ronan Mendes e Classe A Start",
    Prática: "Imersão prática",
    "Postura profissional": "Formação Academy: padrão de bancada e atendimento",
    "Visão de mercado": "Classe A Start: branding, marketing e gestão",
  };

  return {
    bsq: DIMS.map(([d, q]) => ({
      id: uid(),
      d,
      rec: REC[d],
      q: [...q],
      vis: d === "Base técnica" ? [...VIS] : [],
    })),
    bsText: {
      fin: [
        "Gerar leads",
        "Identificar oportunidades",
        "Segmentar profissionais",
        "Personalizar a abordagem",
        "Coletar inteligência de mercado",
        "Recomendar formações",
      ],
      funnel: [
        "Anúncio",
        "Teste",
        "Resultado personalizado",
        "Cadastro autorizado",
        "CRM",
        "Oferta recomendada",
      ],
      creat: [
        "Qual é o seu verdadeiro nível como barbeiro?",
        "Anos de experiência não significam necessariamente evolução.",
        "Você está preparado para a próxima geração da barbearia?",
        "Descubra seu BarberScore.",
      ],
      post: [
        "D+30 · reavaliação",
        "Novas necessidades formativas",
        "D+60 · recomendação de produtos da Academy",
      ],
    },
  };
}
