import { iso, brl, uid, addD } from "../../shared/format";
import { N } from "../../../src/calculations";

type Amount = number | string | null;
type Post = {
  date?: string;
  w?: Amount;
  d?: Amount;
  pilar: string;
  status: string;
  obj?: string;
  ref?: string;
  prod?: string;
  appr?: string;
  etapa?: string;
  tema?: string;
  [key: string]: unknown;
};
type MarketingData = {
  traffic: {
    months?: object[];
    total?: Amount;
    status?: string;
    periods?: object[];
    purposes?: object[];
    sim: { inv: Amount; ticket: Amount; [key: string]: unknown };
    [key: string]: unknown;
  };
  mkt?: object[];
  phases: object[];
  posts: Post[];
  bowtie?: object[];
  bsLeads?: object[];
  checkout?: object;
};
export function upgradeMarketing(d: MarketingData, prev: string[]) {
  /* marketing */
  if (!d.traffic.months) {
    prev.push("Tráfego: " + brl(N(d.traffic.total)) + " → " + brl(3900));
    d.traffic.total = 3900;
    d.traffic.months = (
      [
        ["Janeiro", 2250, 200],
        ["Fevereiro", 350, 375],
        ["Março", 350, 375],
      ] satisfies [string, number, number][]
    ).map(([name, cap, rem]) => ({ id: uid(), name, cap, rem }));
    d.traffic.status = "Proposto";
    delete d.traffic.periods;
    delete d.traffic.purposes;
    d.traffic.sim.inv = 3900;
    d.traffic.sim.ticket = 550;
  }
  d.mkt = d.mkt || [];
  if (!d.phases.some((p) => "start" in p)) {
    d.phases = (
      [
        [
          "Fase 1",
          "Antecipação",
          "",
          "2026-12-30",
          [
            "Teaser com Ricardo",
            "Construção de expectativa",
            "Conteúdos sobre evolução profissional",
            "Curiosidade sobre o convidado",
            "Preparação da comunicação institucional",
          ],
          "",
        ],
        [
          "Fase 2",
          "Revelação",
          "2026-12-31",
          "2027-01-03",
          [
            "Anúncio previsto para 31/12/2026 às 19h",
            "Divulgação oficial de Ronan Mendes",
            "Apresentação do conceito Visagismo Classe A",
            "Conteúdo colaborativo Academy + Ronan, sujeito à aprovação",
          ],
          "Condicionada à formalização do contrato e à aprovação da comunicação.",
        ],
        [
          "Fase 3",
          "Lançamento comercial",
          "2027-01-04",
          "",
          [
            "Landing page",
            "Checkout",
            "Comunicação de pré-venda",
            "Ativação dos barbeiros",
            "Campanhas de tráfego pago",
          ],
          "",
        ],
        [
          "Fase 4",
          "Conversão",
          "",
          "",
          [
            "Remarketing",
            "Prova social",
            "Autoridade de Ronan",
            "Benefícios profissionais",
            "Apresentação do Vasto",
            "Demonstração da experiência",
            "Escassez real de vagas",
          ],
          "",
        ],
        [
          "Fase 5",
          "Última chamada",
          "",
          "",
          [
            "Encerramento de lotes",
            "Vagas restantes",
            "Contagem regressiva",
            "Informações logísticas",
            "Aproveitamento de leads não convertidos",
          ],
          "",
        ],
      ] satisfies [string, string, string, string, string[], string][]
    ).map(([name, title, start, end, items, cond]) => ({
      id: uid(),
      name,
      title,
      start,
      end,
      items,
      cond,
      goal: null,
      status: "Planejado",
    }));
  }
  /* calendário com datas reais */
  const pm: Record<string, string> = {
    "Educação e visagismo": "Visagismo e diferenciação de mercado",
    "Autoridade de Ronan": "Autoridade de Ronan Mendes",
    "Transformação profissional": "Transformação de carreira",
    "Oferta e conversão": "Oferta, lotes e escassez",
    "Experiência e networking": "Networking",
  };
  d.posts.forEach((p) => {
    if (!p.date && p.w != null) {
      p.date = iso(addD(new Date(2026, 11, 28), (N(p.w) - 1) * 7 + N(p.d)));
    }
    const pillar = pm[p.pilar];
    if (pillar) p.pilar = pillar;
    if (p.status === "Produção") p.status = "Em produção";
    if (p.obj == null) p.obj = "";
    if (p.ref == null) p.ref = "";
    if (p.prod == null) p.prod = "";
    if (p.appr == null)
      p.appr = p.pilar === "Autoridade de Ronan Mendes" ? "Pendente" : "Não se aplica";
    if (p.etapa !== "Topo" && p.etapa !== "Meio" && p.etapa !== "Fundo")
      p.etapa = p.etapa || "Meio";
    delete p.w;
    delete p.d;
    delete p.tema;
  });
  /* funil e bowtie */
  d.bowtie =
    d.bowtie ||
    (
      [
        [
          "Aquisição",
          [
            "Anúncios",
            "Instagram",
            "Ronan Mendes",
            "Barbeiros embaixadores",
            "Parceiros",
            "Indicações",
            "Rede Over Barber",
          ],
        ],
        [
          "Qualificação",
          ["Landing page", "BarberScore", "Cadastro de interessados", "WhatsApp comercial"],
        ],
        [
          "Conversão",
          [
            "Compra direta do workshop",
            "Venda consultiva do prático",
            "Recuperação de checkout",
            "Remarketing",
          ],
        ],
        [
          "Entrega de valor",
          [
            "Experiência no Vasto",
            "Workshop",
            "Imersão prática",
            "Networking",
            "Ativação das marcas",
          ],
        ],
        [
          "Retenção",
          [
            "Relacionamento pós-evento",
            "Comunidade Academy",
            "Conteúdos exclusivos",
            "Educação continuada",
          ],
        ],
        [
          "Expansão",
          [
            "Cursos digitais",
            "Novas imersões Classe A",
            "Falcon Men's Care",
            "BarbSuite",
            "Novos serviços e produtos educacionais",
          ],
        ],
      ] satisfies [string, string[]][]
    ).map(([name, items]) => ({ id: uid(), name, items }));
  d.bsLeads = d.bsLeads || [];
  d.checkout = d.checkout || {
    platforms: "BarbSuite e Asaas",
    status: "Acompanhamento manual — sem integração ativa",
    notes: "Quando houver integração real, registrar aqui. Até lá, vendas são lançadas no CRM.",
  };
}
