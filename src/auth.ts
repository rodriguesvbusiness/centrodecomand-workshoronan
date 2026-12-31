import { admin } from "better-auth/plugins/admin";
import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { MongoClient } from "mongodb";
import { passwordLimits } from "./password-policy";
export function createAuth(
  client: MongoClient,
  database: string,
  baseURL: string,
  secret: string,
) {
  return betterAuth({
    database: mongodbAdapter(client.db(database), { transaction: false }),
    plugins: [admin()],
    user: {
      additionalFields: {
        mustChangePassword: { type: "boolean", required: false, input: false },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/change-password") return;
        const session = await getSessionFromCtx(ctx);
        if (!session) throw new APIError("UNAUTHORIZED");
        if (!session.user.mustChangePassword) throw new APIError("FORBIDDEN");
        const { currentPassword, newPassword } = ctx.body ?? {};
        if (
          typeof currentPassword === "string" &&
          typeof newPassword === "string" &&
          currentPassword.normalize("NFKC") === newPassword.normalize("NFKC")
        )
          throw new APIError("BAD_REQUEST", {
            code: "PASSWORD_REUSED",
            message: "Escolha uma senha diferente da temporária.",
          });
        return {
          context: { body: { ...ctx.body, revokeOtherSessions: true } },
        };
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/change-password" || !ctx.context.newSession) return;
        await ctx.context.internalAdapter.updateUser(
          ctx.context.newSession.user.id,
          {
            mustChangePassword: false,
          },
        );
      }),
    },
    baseURL,
    secret,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: passwordLimits.minLength,
      maxPasswordLength: passwordLimits.maxLength,
    },
    advanced: { useSecureCookies: baseURL.startsWith("https://") },
    rateLimit: { enabled: true, window: 60, max: 15, storage: "database" },
  });
}
