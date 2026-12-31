import { MongoClient } from "mongodb";
import { createUsers } from "./users";
import { createAuth } from "./auth";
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
const input: unknown = JSON.parse(await Bun.stdin.text());
const client = new MongoClient(MONGO_URL);
await client.connect();
try {
  const auth = createAuth(client, MONGO_DATABASE, BASE_URL, BETTER_AUTH_SECRET);
  await createUsers(client.db(MONGO_DATABASE), auth, []).create(input);
  console.log("Usuário criado.");
} finally {
  await client.close();
}
