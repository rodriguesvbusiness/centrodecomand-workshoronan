import { recordList } from "./changes";
export { diff, applyChanges, type State, type Change } from "./changes";

import { z } from "zod";
import { panelSchema } from "./panel-schema";

const json: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number().finite(),
    z.string(),
    z.array(json),
    z.record(
      z
        .string()
        .refine((k) => !["__proto__", "constructor", "prototype"].includes(k)),
      json,
    ),
  ]),
);
export const stateSchema = z
  .record(
    z
      .string()
      .refine((k) => !["__proto__", "constructor", "prototype"].includes(k)),
    json,
  )
  .superRefine((s, ctx) => {
    if (
      !s.meta ||
      typeof s.meta !== "object" ||
      !Array.isArray(s.lots) ||
      !Array.isArray(s.costs)
    )
      ctx.addIssue({ code: "custom", message: "Formato do painel inválido" });
    for (const key of ["lots", "costs", "crm", "cash", "tasks"]) {
      const value = s[key];
      if (value !== undefined && !recordList(value))
        ctx.addIssue({
          code: "custom",
          message: `Registros inválidos: ${key}`,
        });
    }
    if (Object.hasOwn(s, "v")) {
      const result = panelSchema.safeParse(s);
      if (!result.success)
        for (const issue of result.error.issues)
          ctx.addIssue({
            code: "custom",
            path: issue.path,
            message: issue.message,
          });
    }
    if (JSON.stringify(s).length > 2_000_000)
      ctx.addIssue({
        code: "custom",
        message: "Painel excede o limite de tamanho",
      });
  });
