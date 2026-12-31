import { admin } from "better-auth/plugins/admin";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { MongoClient } from "mongodb";
export function createAuth(
  client: MongoClient,
  database: string,
  baseURL: string,
  secret: string,
) {
  return betterAuth({
    database: mongodbAdapter(client.db(database), { transaction: false }),
    plugins: [admin()],
    baseURL,
    secret,
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    advanced: { useSecureCookies: baseURL.startsWith("https://") },
    rateLimit: { enabled: true, window: 60, max: 15, storage: "database" },
  });
}
