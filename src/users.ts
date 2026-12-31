import { MongoServerError, type Db } from "mongodb";
import { z } from "zod";
import type { createAuth } from "./auth";

const limit = 3;
export const accountInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(12).max(128),
});
export type NewUser = z.infer<typeof accountInput>;
type Account = Pick<NewUser, "name" | "email"> & { panelSlot?: number };
export class UserConflict extends Error {}

export function createUsers(
  db: Db,
  auth: ReturnType<typeof createAuth>,
  adminEmails: string[],
) {
  const users = db.collection<Account>("user");
  const isAdmin = (email: string) => adminEmails.includes(email.toLowerCase());

  async function list() {
    const accounts = await users
      .find({}, { projection: { _id: 0, name: 1, email: 1 } })
      .sort({ _id: 1 })
      .toArray();
    return {
      limit,
      users: accounts.map(({ name, email }) => ({
        name,
        email,
        admin: isAdmin(email),
      })),
    };
  }

  async function create(data: unknown) {
    const account = accountInput.parse(data);
    // O índice esparso preserva as contas existentes e impede que dois cadastros ocupem a última vaga.
    await users.createIndex({ panelSlot: 1 }, { unique: true, sparse: true });
    const accounts = await users
      .find({}, { projection: { email: 1, panelSlot: 1 } })
      .toArray();
    if (accounts.some((u) => u.email.toLowerCase() === account.email))
      throw new UserConflict("Este e-mail já está cadastrado.");
    if (accounts.length >= limit)
      throw new UserConflict("Limite de três usuários atingido.");
    const panelSlot = Array.from({ length: limit }, (_, i) => i + 1).find(
      (slot) => !accounts.some((u) => u.panelSlot === slot),
    );
    try {
      // API administrativa no servidor. A sessão do administrador permanece a mesma.
      await auth.api.createUser({ body: { ...account, data: { panelSlot } } });
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000)
        throw new UserConflict(
          "Outro cadastro foi concluído. Atualize a lista e tente novamente.",
        );
      throw error;
    }
  }
  return { list, create, isAdmin };
}
export type UserService = ReturnType<typeof createUsers>;
export type UserList = Awaited<ReturnType<UserService["list"]>>;
