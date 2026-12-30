import { MongoClient } from "mongodb";
import { createAuth } from "../src/auth";
const {
  MONGO_URL,
  MONGO_DATABASE = "painel",
  BASE_URL,
  BETTER_AUTH_SECRET,
} = process.env;
if (
  !MONGO_URL ||
  !BASE_URL ||
  !BETTER_AUTH_SECRET ||
  BETTER_AUTH_SECRET.length < 32
)
  throw new Error("Configure as variáveis de ambiente");
const input = JSON.parse(await Bun.stdin.text()) as {
  name?: string;
  email?: string;
  password?: string;
};
if (
  !input.name ||
  !input.email ||
  !input.password ||
  input.password.length < 12
)
  throw new Error(
    "Informe name, email e password (mínimo de 12 caracteres) em JSON pela entrada padrão",
  );
const client = new MongoClient(MONGO_URL);
await client.connect();
try {
  if (
    (await client.db(MONGO_DATABASE).collection("user").countDocuments()) >= 3
  )
    throw new Error("Limite de três usuários atingido");
  await createAuth(
    client,
    MONGO_DATABASE,
    BASE_URL,
    BETTER_AUTH_SECRET,
  ).api.signUpEmail({
    body: { name: input.name, email: input.email, password: input.password },
  });
  console.log("Usuário criado.");
} finally {
  await client.close();
}
