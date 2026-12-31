import { MongoServerError, type Db } from "mongodb";
import { APIError } from "better-auth/api";
import { z } from "zod";
import type { createAuth } from "./auth";
import { passwordLimits } from "./password-policy";
import { createProfiles, emailInput, UserConflict } from "./profiles";

export const accountInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: emailInput,
  password: z
    .string()
    .min(passwordLimits.minLength)
    .max(passwordLimits.maxLength),
});
export type NewUser = z.infer<typeof accountInput>;
type Account = Pick<NewUser, "name" | "email">;

export async function createUsers(
  db: Db,
  auth: ReturnType<typeof createAuth>,
  adminEmails: string[],
) {
  const users = db.collection<Account>("user");
  const profiles = createProfiles(db, adminEmails);
  const firstAdmin = await profiles.initialize();

  async function list() {
    const admins = await profiles.listAdmins();
    const accounts = await users
      .find({}, { projection: { _id: 0, name: 1, email: 1 } })
      .sort({ _id: 1 })
      .toArray();
    return {
      users: accounts.map(({ name, email }) => ({
        name,
        email,
        admin: admins.has(email),
      })),
    };
  }

  async function create(data: unknown) {
    const account = accountInput.parse(data);
    const pending = firstAdmin && (await profiles.initialize());
    if (pending && account.email !== pending)
      throw new UserConflict(
        "Use o primeiro e-mail configurado em ADMIN_EMAILS.",
      );
    try {
      // API administrativa no servidor. A sessão do administrador permanece a mesma.
      await auth.api.createUser({
        body: { ...account, data: { mustChangePassword: true } },
      });
      if (pending) await profiles.initialize();
    } catch (error) {
      if (
        (error instanceof MongoServerError && error.code === 11000) ||
        (error instanceof APIError &&
          error.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")
      )
        throw new UserConflict("Este e-mail já está cadastrado.");
      throw error;
    }
  }
  return {
    list,
    create,
    firstAdmin,
    initialize: profiles.initialize,
    isAdmin: profiles.isAdmin,
    changeProfile: profiles.change,
  };
}
export type UserService = Awaited<ReturnType<typeof createUsers>>;
export type UserList = Awaited<ReturnType<UserService["list"]>>;
