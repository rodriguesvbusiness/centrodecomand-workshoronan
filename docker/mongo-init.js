// Executado pelo mongosh uma vez, quando o volume do MongoDB está vazio.
db.createUser({
  user: "painel",
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: "readWrite", db: db.getName() }],
});
