import { z } from "zod";

const object = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const lists =
  "cats lots prac costs crm cash tasks amb otherRev mkt channels creatives posts intel risks suppliers contracts kpis weekly team roles frentes phases funnels spProfiles bsq scens bsLeads ops pend decisions bowtie".split(
    " ",
  );
const strings = new Set(["roles", "frentes", "spProfiles"]);
const objects =
  "meta sp occ ambCfg fees sim traffic bs interviews raci strategy bsText checkout eco vastoAlt pracInfo hist".split(
    " ",
  );

export const panelSchema = z
  .record(z.string(), z.unknown())
  .superRefine((s, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    if (s.v !== 2) issue(["v"], "A versão do painel deve ser 2");
    const header = z
      .object({
        meta: z.object({
          name: z.string(),
          ronanStatus: z.string(),
          dateWs: z.string(),
          datePr: z.string(),
          status: z.string(),
          local: z.string(),
        }),
        menu: z
          .array(
            z.object({
              id: z.string(),
              label: z.string(),
              hidden: z.boolean(),
            }),
          )
          .min(1),
        hist: z.record(z.iso.date(), z.number().finite()),
      })
      .safeParse(s);
    if (!header.success)
      for (const problem of header.error.issues)
        issue(
          problem.path.map(String),
          "Dados do cabeçalho, menu ou histórico inválidos",
        );
    for (const key of objects)
      if (!object(s[key])) issue([key], "Objeto obrigatório inválido");
    const list = (value: unknown, path: (string | number)[], ids = true) => {
      if (!Array.isArray(value)) {
        issue(path, "Lista obrigatória inválida");
        return;
      }
      if (!ids) {
        if (value.some((x) => typeof x !== "string"))
          issue(path, "Lista deve conter textos");
        return;
      }
      const seen = new Set<string>();
      value.forEach((x, i) => {
        if (!object(x) || typeof x.id !== "string" || !x.id.trim())
          issue([...path, i, "id"], "Identificador obrigatório");
        else if (seen.has(x.id))
          issue([...path, i, "id"], "Identificador duplicado");
        else seen.add(x.id);
      });
    };
    for (const key of lists) list(s[key], [key], !strings.has(key));
    list(s.menu, ["menu"]);
    const nested: Record<string, string[]> = {
      sp: ["quotas", "alt", "leads"],
      occ: ["cats"],
      fees: ["methods"],
      traffic: ["months"],
      bs: ["kpis"],
      strategy: ["objectives", "products"],
      eco: ["brands", "opps"],
    };
    for (const [key, fields] of Object.entries(nested))
      if (object(s[key]))
        for (const field of fields) list(s[key][field], [key, field]);
    for (const [key, fields] of Object.entries({
      strategy: ["chain"],
      bsText: ["fin", "funnel", "creat", "post"],
      eco: ["logic"],
      sp: ["territories"],
    }))
      if (object(s[key]))
        for (const field of fields) list(s[key][field], [key, field], false);
    if (object(s.strategy) && Array.isArray(s.strategy.products))
      s.strategy.products.forEach((p: any, i: number) => {
        if (object(p)) list(p.items, ["strategy", "products", i, "items"]);
      });
    for (const [key, fields] of Object.entries({
      phases: ["items"],
      funnels: ["steps"],
      bowtie: ["items"],
      bsq: ["q", "vis"],
    }))
      arrayEntries(s[key], (x, i) =>
        fields.forEach((field) => list(x[field], [key, i, field], false)),
      );
    if (object(s.traffic) && !object(s.traffic.sim))
      issue(["traffic", "sim"], "Objeto obrigatório inválido");
    if (object(s.fees)) {
      if (!object(s.fees.src))
        issue(["fees", "src"], "Taxas por fonte obrigatórias");
      else
        for (const k of ["ws", "pr", "sp", "ot"])
          if (!object(s.fees.src[k]))
            issue(["fees", "src", k], "Taxa obrigatória");
    }
    const array = (v: unknown): any[] =>
      Array.isArray(v) ? v.filter(object) : [];
    const ids = (v: unknown, field = "id") =>
      new Set(array(v).map((x) => x[field]));
    const ref = (
      value: unknown,
      targets: Set<unknown>,
      path: (string | number)[],
    ) => {
      if (
        value !== undefined &&
        value !== "" &&
        (typeof value !== "string" || !targets.has(value))
      )
        issue(path, "Referência não encontrada");
    };
    const costs = ids(s.costs),
      cats = ids(s.cats),
      lots = ids(s.lots, "name"),
      ambassadors = ids(s.amb, "name"),
      crm = ids(s.crm),
      leads = ids(s.bsLeads),
      occ = new Set([
        ...ids(object(s.occ) ? s.occ.cats : []),
        ...ids(object(s.occ) ? s.occ.cats : [], "name"),
      ]);
    array(s.cash).forEach((x, i) => ref(x.ref, costs, ["cash", i, "ref"]));
    if (object(s.sp))
      array(s.sp.leads).forEach((x, i) =>
        ref(x.costId, costs, ["sp", "leads", i, "costId"]),
      );
    array(s.crm).forEach((x, i) => {
      for (const [key, target] of [
        ["lot", lots],
        ["amb", ambassadors],
        ["occCat", occ],
        ["bsId", leads],
      ] as const)
        ref(x[key], target, ["crm", i, key]);
    });
    array(s.bsLeads).forEach((x, i) =>
      ref(x.crmId, crm, ["bsLeads", i, "crmId"]),
    );
    array(s.lots).forEach((x, i) => {
      for (const key of ["q", "p"]) {
        if (!object(x[key])) {
          issue(["lots", i, key], "Valores por categoria obrigatórios");
          continue;
        }
        for (const [id, value] of Object.entries(x[key])) {
          if (!cats.has(id))
            issue(["lots", i, key, id], "Categoria não encontrada");
          if (
            value !== null &&
            (typeof value !== "number" || !Number.isFinite(value))
          )
            issue(["lots", i, key, id], "Informe um número ou nulo");
        }
        for (const id of cats)
          if (typeof id === "string" && !Object.hasOwn(x[key], id))
            issue(["lots", i, key, id], "Valor da categoria obrigatório");
      }
    });
    const numeric: Record<string, string[]> = {
      prac: ["q", "p"],
      costs: ["orc", "contr", "pago"],
      crm: ["qty", "vWs", "vPr", "disc", "paid", "refund"],
      cash: ["v"],
      otherRev: ["v", "recv"],
      mkt: ["inv", "sales", "rev"],
    };
    for (const [key, fields] of Object.entries(numeric))
      array(s[key]).forEach((x, i) =>
        fields.forEach((field) => {
          const v = x[field];
          if (
            v !== undefined &&
            v !== null &&
            (typeof v !== "number" || !Number.isFinite(v))
          )
            issue([key, i, field], "Informe um número ou nulo");
        }),
      );
  });

function arrayEntries(
  value: unknown,
  visit: (row: Record<string, any>, index: number) => void,
) {
  if (Array.isArray(value))
    value.forEach((row, i) => {
      if (object(row)) visit(row, i);
    });
}
