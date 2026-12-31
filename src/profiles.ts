import type { Db } from "mongodb";
import { z } from "zod";

export class UserConflict extends Error {}
export class ProfileConfigError extends Error {}
export const adminEmailsSchema = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.email()));

export const emailInput = z.string().trim().toLowerCase().pipe(z.email());
const profileInput = z.strictObject({ email: emailInput, admin: z.boolean() });
export type ProfileChange = z.infer<typeof profileInput>;

type Access = { _id: string; admins: string[] };

export function createProfiles(db: Db, initialEmails: string[]) {
  const access = db.collection<Access>("panelAccess");
  const accounts = db.collection<{ email: string }>("user");
  const key = { _id: "panel" };

  async function initialize() {
    if (await access.findOne(key)) return;

    // Só contas existentes entram na migração. E-mails futuros não reservam privilégios.
    if (!initialEmails.length)
      throw new ProfileConfigError(
        "Defina ADMIN_EMAILS para o primeiro acesso.",
      );
    if (!(await accounts.findOne({}, { projection: { _id: 1 } })))
      return initialEmails[0];
    const admins = await accounts.distinct("email", {
      email: { $in: initialEmails },
    });
    if (!admins.length)
      throw new ProfileConfigError(
        "ADMIN_EMAILS deve incluir uma conta existente na primeira migração.",
      );
    await access.updateOne(key, { $setOnInsert: { admins } }, { upsert: true });
  }

  async function isAdmin(email: string) {
    return !!(await access.findOne(
      { ...key, admins: email },
      { projection: { _id: 1 } },
    ));
  }

  async function listAdmins() {
    return new Set((await access.findOne(key))?.admins);
  }

  async function change(actor: string, data: unknown) {
    const { email, admin } = profileInput.parse(data);
    if (!(await accounts.findOne({ email }, { projection: { _id: 1 } })))
      throw new UserConflict("Usuário não encontrado. Atualize a lista.");

    // O MongoDB verifica o autor e a existência de outro administrador na mesma escrita.
    const result = await access.findOneAndUpdate(
      {
        ...key,
        admins: actor,
        ...(!admin && { "admins.1": { $exists: true } }),
      },
      admin ? { $addToSet: { admins: email } } : { $pull: { admins: email } },
      { returnDocument: "after" },
    );
    if (!result)
      throw new UserConflict(
        "Confira seu acesso. É preciso manter pelo menos um administrador.",
      );
    return result.admins.includes(actor);
  }
  return { initialize, change, isAdmin, listAdmins };
}
