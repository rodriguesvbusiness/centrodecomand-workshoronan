import { timingSafeEqual } from "node:crypto";
import type { Db } from "mongodb";
import { z } from "zod";
import type { createAuth } from "./auth";

const input = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().toLowerCase(),
  password: z.string().min(12).max(128),
  code: z.string().max(256).optional(),
});

const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export function createSetup(
  db: Db,
  auth: ReturnType<typeof createAuth>,
  origin: string,
  admin: string,
  token?: string,
) {
  const url = new URL(origin);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Em domínio externo, o operador precisa habilitar a configuração explicitamente.
  if (!local && (url.protocol !== "https:" || !token)) return;
  const users = db.collection("user");
  const pending = async () =>
    !(await users.findOne({}, { projection: { _id: 1 } }));

  return {
    local,
    pending,
    available(request: Request, address?: string) {
      if (
        local &&
        (!loopback.has(address ?? "") ||
          request.headers.get("host") !== url.host)
      )
        return false;
      return pending();
    },
    async register(data: unknown, headers: Headers) {
      const parsed = input.safeParse(data);
      if (!parsed.success)
        return Response.json(
          { error: "Confira nome, e-mail e senha de 12 a 128 caracteres." },
          { status: 400 },
        );
      const { name, email, password, code } = parsed.data;
      if (!local) {
        const expected = Buffer.from(token!);
        const supplied = Buffer.from(code ?? "");
        if (
          expected.length !== supplied.length ||
          !timingSafeEqual(expected, supplied)
        )
          return Response.json(
            { error: "Código de configuração inválido." },
            { status: 403 },
          );
      }
      if (email !== admin)
        return Response.json(
          { error: "Use o primeiro e-mail configurado em ADMIN_EMAILS." },
          { status: 403 },
        );

      // O adaptador MongoDB do Better Auth já cria um índice único por e-mail.
      return auth.api.signUpEmail({
        body: { name, email, password },
        headers,
        asResponse: true,
      });
    },
  };
}
