import { uid } from "../../shared/format";
import { withIds } from "./withIds";

export function seedStrategy() {
  return {
    strategy: {
      thesis:
        "O workshop não é só um evento educacional. É uma plataforma de autoridade, aquisição, receita e expansão da Over Barber Academy.",
      concept: "O próximo nível da barbearia começa pela imagem.",
      value:
        "Conectar visagismo, técnica, desenvolvimento profissional, posicionamento e experiência em um único dia, no Vasto, com continuidade na imersão prática.",
      chain: [
        "Conteúdo e tráfego",
        "BarberScore",
        "Workshop",
        "Imersão prática",
        "Novas formações",
        "Comunidade profissional",
        "Próximos eventos",
      ],
      objectives: withIds([
        { t: "Lucratividade", d: "Gerar receita e lucro direto, com meta de R$ 30 mil." },
        { t: "Autoridade", d: "Consolidar a Over Barber Academy como referência em formação." },
        { t: "Aquisição", d: "Captar uma comunidade qualificada de profissionais." },
        { t: "Relacionamento comercial", d: "Fortalecer patrocinadores e parceiros estratégicos." },
        {
          t: "Continuidade educacional",
          d: "Abrir caminho para as próximas formações da Academy.",
        },
      ]),
      products: (
        [
          [
            "Ingresso Prata",
            "80 vagas planejadas",
            [
              ["Workshop presencial", "Premissa"],
              ["Conteúdo técnico", "Premissa"],
              ["Networking", "Premissa"],
              ["Coffee breaks e alimentação conforme escopo aprovado", "Pendente de validação"],
            ],
          ],
          [
            "Ingresso Ouro",
            "20 vagas planejadas",
            [
              ["Acesso ao workshop", "Premissa"],
              ["Experiência diferenciada", "Premissa"],
              ["Almoço reservado com Ronan Mendes e a diretoria", "Pendente de validação"],
              ["Benefícios premium a definir em contrato", "Pendente de validação"],
            ],
          ],
          [
            "Imersão prática",
            "12 vagas planejadas",
            [
              ["Formação prática exclusiva", "Em negociação"],
              ["Aprofundamento profissional", "Premissa"],
              ["Venda consultiva", "Premissa"],
            ],
          ],
        ] satisfies [string, string, [string, string][]][]
      ).map(([name, sub, it]) => ({
        id: uid(),
        name,
        sub,
        items: it.map(([t, st]) => ({ id: uid(), t, st })),
      })),
    },
    phases: withIds([
      {
        name: "Fase 1",
        title: "Antecipação e abertura",
        from: 90,
        to: 61,
        goal: 25,
        items: [
          "Construção de autoridade",
          "Lançamento do BarberScore",
          "Captação de lista VIP",
          "Abertura do primeiro lote",
        ],
      },
      {
        name: "Fase 2",
        title: "Tração comercial",
        from: 60,
        to: 31,
        goal: 65,
        items: [
          "Educação",
          "Provas de autoridade",
          "Campanhas de conversão",
          "Nutrição de leads",
          "Venda consultiva do prático",
        ],
      },
      {
        name: "Fase 3",
        title: "Aceleração e fechamento",
        from: 30,
        to: 0,
        goal: 100,
        items: [
          "Remarketing",
          "Recuperação de leads",
          "Quebra de objeções",
          "Fechamento das vagas restantes",
        ],
      },
    ]),
    funnels: withIds([
      {
        name: "Funil principal",
        steps: [
          "Tráfego",
          "BarberScore",
          "Diagnóstico individual",
          "Captura de lead",
          "CRM",
          "Nutrição",
          "Workshop Prata/Ouro",
          "Imersão prática",
          "Academy",
        ],
      },
      {
        name: "Funil secundário",
        steps: [
          "Conteúdo de Ronan",
          "Landing page",
          "Checkout",
          "Workshop",
          "Oferta de aprofundamento",
        ],
      },
    ]),
    spProfiles: [
      "Máquinas e equipamentos profissionais",
      "Distribuidores para barbeiros",
      "Móveis e cadeiras de barbearia",
      "Instituições financeiras e meios de pagamento",
      "Cosméticos profissionais (respeitando a Falcon Men's Care)",
      "Óticas e acessórios masculinos",
      "Serviços empresariais",
      "Eventos e hotelaria",
    ],
  };
}
