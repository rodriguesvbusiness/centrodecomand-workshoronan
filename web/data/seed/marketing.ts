import { uid } from "../../shared/format";
import { withIds } from "./withIds";

export function seedMarketing() {
  const weeks: [string, string[]][] = [
    [
      "Curiosidade",
      [
        "Futuro da barbearia",
        "Diferença entre técnica e imagem",
        "Introdução ao visagismo",
        "Teaser do evento",
        "Lançamento do BarberScore",
      ],
    ],
    [
      "Autoridade",
      [
        "Revelação de Ronan",
        "Apresentação do convidado",
        "Conteúdo técnico",
        "Convite para a lista VIP",
        "Diagnóstico profissional",
      ],
    ],
    [
      "Abertura",
      [
        "Anúncio oficial",
        "Convite de Ronan",
        "Apresentação do evento",
        "Comparativo dos ingressos",
        "Experiência no Vasto",
      ],
    ],
    [
      "Primeiro lote",
      [
        "Benefícios",
        "Dúvidas",
        "Relevância profissional",
        "Conteúdos da Academy",
        "Fechamento real do lote",
      ],
    ],
    [
      "Transformação",
      ["Valor percebido", "Posicionamento", "Transformações", "Personalização", "Segundo lote"],
    ],
    [
      "Educação técnica",
      [
        "Análise facial",
        "Fundamentos do visagismo",
        "Indicação de cortes",
        "Demonstrações",
        "Diagnóstico BarberScore",
      ],
    ],
    [
      "Experiência premium",
      ["Networking", "Ingresso Ouro", "Estrutura", "Benefícios", "Introdução ao prático"],
    ],
    [
      "Prova social",
      [
        "Depoimentos autorizados",
        "Embaixadores",
        "Dúvidas",
        "Participantes confirmados",
        "Conversão",
      ],
    ],
    ["Último lote", ["Contagem regressiva", "Programação", "Bastidores", "Convite", "Oferta"]],
    [
      "Objeções",
      [
        "Investimento em educação",
        "Perfil ideal do participante",
        "Aplicabilidade",
        "Pagamento",
        "Depoimentos",
      ],
    ],
    [
      "Experiência",
      [
        "Patrocinadores confirmados",
        "Imersão prática",
        "Estrutura do evento",
        "Networking",
        "Disponibilidade atual de vagas",
      ],
    ],
    [
      "Fechamento",
      [
        "Informações finais",
        "Programação",
        "Convite final de Ronan",
        "Últimas oportunidades reais",
        "Programação",
      ],
    ],
    [
      "Cobertura",
      [
        "Montagem",
        "Recepção",
        "Chegada de Ronan",
        "Cobertura em tempo real",
        "Depoimentos",
        "Aftermovie",
      ],
    ],
  ];
  const days: [string, string, string, string][] = [
    ["Reel", "Autoridade de Ronan", "Reel de autoridade", "18:30"],
    ["Carrossel", "Educação e visagismo", "Carrossel educativo", "12:00"],
    ["Reel", "Transformação profissional", "Reel de transformação profissional", "18:30"],
    ["Carrossel", "Oferta e conversão", "Carrossel de oferta ou objeções", "12:00"],
    ["Reel", "Oferta e conversão", "Reel de conversão", "18:30"],
    ["Stories", "Experiência e networking", "Stories de comunidade e bastidores", "10:00"],
    ["Stories", "Educação e visagismo", "Stories de interação", "10:00"],
  ];
  const posts: {
    id: string;
    w: number;
    d: number;
    time: string;
    pilar: string;
    fmt: string;
    tema: string;
    head: string | undefined;
    copy: string;
    cta: string;
    resp: string;
    status: string;
    canal: string;
    etapa: string;
  }[] = [];
  weeks.forEach(([th, tp], w) => {
    days.forEach((d, i) => {
      const topic = i < 5 ? tp[i] : i === 5 && tp[5] ? tp[5] : d[2];
      posts.push({
        id: uid(),
        w: w + 1,
        d: i,
        time: d[3],
        pilar: d[1],
        fmt: d[0],
        tema: th,
        head: topic,
        copy: "",
        cta: i >= 3 && i < 5 ? "Garanta sua vaga" : "Saiba mais",
        resp: "Marketing",
        status: "Ideia",
        canal: "Instagram",
        etapa: w < 2 ? "Topo" : w < 8 ? "Meio" : "Fundo",
      });
    });
    if (w % 2 === 1 && w < 12)
      posts.push({
        id: uid(),
        w: w + 1,
        d: 2,
        time: "20:00",
        pilar: "Autoridade de Ronan",
        fmt: "Live",
        tema: th,
        head: "Live quinzenal: " + th.toLowerCase(),
        copy: "Sujeita à disponibilidade dos participantes.",
        cta: "Ative o lembrete",
        resp: "Marketing",
        status: "Ideia",
        canal: "Instagram",
        etapa: "Meio",
      });
  });
  const cr = (
    [
      [
        "Você corta cabelo ou constrói imagens?",
        "Topo",
        "Reel",
        "Pré-lançamento",
        "Provocar a diferença entre corte e imagem.",
      ],
      [
        "Saber cortar cabelo já não é suficiente.",
        "Topo",
        "Reel",
        "Pré-lançamento",
        "Mostrar que técnica sozinha não diferencia.",
      ],
      [
        "Por que o mesmo corte não funciona em todos os rostos?",
        "Topo",
        "Carrossel",
        "Pré-lançamento",
        "Explicar o papel do formato do rosto.",
      ],
      [
        "Ronan Mendes em Fortaleza.",
        "Meio",
        "Reel",
        "Abertura",
        "Anunciar o convidado com autoridade.",
      ],
      [
        "Aprenda visagismo com Ronan Mendes.",
        "Meio",
        "Vídeo",
        "Abertura",
        "Apresentar o que será ensinado.",
      ],
      [
        "O conhecimento que transforma a forma de atender.",
        "Meio",
        "Carrossel",
        "Tração",
        "Ligar visagismo a atendimento consultivo.",
      ],
      [
        "Um novo nível de formação profissional.",
        "Meio",
        "Reel",
        "Tração",
        "Posicionar a Academy.",
      ],
      [
        "Workshop Ronan Mendes 2027.",
        "Fundo",
        "Imagem",
        "Tração",
        "Apresentar data, local e ingressos.",
      ],
      [
        "Escolha seu nível de experiência.",
        "Fundo",
        "Carrossel",
        "Tração",
        "Comparar Prata, Ouro e prático.",
      ],
      ["Da teoria à prática.", "Fundo", "Reel", "Tração", "Apresentar a imersão prática."],
      [
        "Ainda está em dúvida sobre participar?",
        "Remarketing",
        "Reel",
        "Fechamento",
        "Responder objeções.",
      ],
      [
        "O que você vai aprender com Ronan Mendes.",
        "Remarketing",
        "Carrossel",
        "Fechamento",
        "Detalhar a programação.",
      ],
      [
        "Conheça tudo que está incluso no ingresso.",
        "Remarketing",
        "Carrossel",
        "Fechamento",
        "Mostrar o que cada ingresso inclui.",
      ],
      [
        "O próximo lote está chegando.",
        "Fundo",
        "Story",
        "Tração",
        "Criar urgência real de virada de lote.",
      ],
      [
        "Últimas vagas disponíveis.",
        "Fundo",
        "Story",
        "Fechamento",
        "Fechar vagas restantes, só com estoque real.",
      ],
      [
        "Um investimento na sua evolução profissional.",
        "Remarketing",
        "Reel",
        "Fechamento",
        "Reenquadrar preço como investimento.",
      ],
    ] satisfies [string, string, string, string, string][]
  ).map(([head, etapa, fmt, camp, obj]) => ({
    id: uid(),
    head,
    obj,
    etapa,
    fmt,
    camp,
    pub: "Barbeiros e donos de barbearia de Fortaleza",
    hook: head,
    rot: "",
    copy: "",
    cta: etapa === "Topo" ? "Faça seu BarberScore" : "Garanta sua vaga",
    status: "Ideia",
    resp: "Marketing",
    inv: null,
    res: "",
  }));
  return {
    channels: (
      [
        ["Tráfego pago", 50],
        ["Base Over Barber e Academy", 20],
        ["Embaixadores e indicações", 15],
        ["Audiência orgânica de Ronan", 10],
        ["Parceiros comerciais", 5],
      ] satisfies [string, number][]
    ).map(([name, goal]) => ({ id: uid(), name, goal })),
    traffic: {
      total: 6000,
      periods: withIds([
        { name: "Pré-lançamento e abertura", v: 1500 },
        { name: "Tração comercial", v: 2700 },
        { name: "Remarketing e fechamento", v: 1800 },
      ]),
      purposes: withIds([
        { name: "Autoridade e aquisição", v: 1800 },
        { name: "Captação de leads", v: 1800 },
        { name: "Conversão de ingressos", v: 1500 },
        { name: "Remarketing", v: 900 },
      ]),
      bsTest: 1500,
      sim: { inv: 6000, cpl: 12, conv: 10, org: 50, ticket: 534, extra: 0 },
    },
    creatives: cr,
    posts,
  };
}
