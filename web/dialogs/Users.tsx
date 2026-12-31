import { useEffect, useState, type FormEvent } from "react";
import type { PanelApi } from "../../src/client";
import type { UserList } from "../../src/users";
import { Field } from "../ui/Fields";

type Props = { api: Pick<PanelApi, "listUsers" | "createUser"> };

export function Users({ api }: Props) {
  const [list, setList] = useState<UserList>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    api.listUsers().then(
      (result) => {
        if (active) setList(result);
      },
      () => {
        if (active) setError("Não foi possível carregar os usuários.");
      },
    );
    return () => {
      active = false;
    };
  }, [api, reload]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get("password"));
    setMessage("");
    if (password !== fields.get("confirmation")) {
      setError("As senhas não coincidem.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await api.createUser({
        name: String(fields.get("name")),
        email: String(fields.get("email")),
        password,
      });
      setList(result);
      setMessage("Usuário cadastrado.");
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao cadastrar usuário.");
      setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  }
  if (!list)
    return error ? (
      <div role="alert">
        {error}{" "}
        <button
          onClick={() => {
            setError("");
            setReload((n) => n + 1);
          }}
        >
          Tentar novamente
        </button>
      </div>
    ) : (
      <div aria-busy="true">Carregando usuários…</div>
    );

  return (
    <>
      <div className="row settings-heading">
        <h3>Usuários cadastrados</h3>
        <span className="small muted">
          {list.users.length} de {list.limit} contas
        </span>
      </div>
      <ul className="account-list">
        {list.users.map((user) => (
          <li key={user.email}>
            <div>
              <strong>{user.name}</strong>
              <div className="small muted">{user.email}</div>
            </div>
            <span className="account-role">{user.admin ? "Administrador" : "Editor"}</span>
          </li>
        ))}
      </ul>
      {message && (
        <span className="account-success" role="status">
          {message}
        </span>
      )}
      {error && (
        <span className="import-error" role="alert">
          {error}
        </span>
      )}
      {list.users.length >= list.limit ? (
        <div className="muted">Limite de contas atingido.</div>
      ) : (
        <form onSubmit={submit}>
          <h3>Novo usuário</h3>
          <div className="account-fields">
            <Field l="Nome">
              <input name="name" required maxLength={100} pattern=".*\S.*" autoComplete="off" />
            </Field>
            <Field l="E-mail">
              <input name="email" type="email" required autoComplete="off" />
            </Field>
            <Field l="Senha">
              <input
                type="password"
                name="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
            </Field>
            <Field l="Confirme a senha">
              <input
                type="password"
                name="confirmation"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
            </Field>
          </div>
          <div className="row settings-heading">
            <span className="small muted">Use de 12 a 128 caracteres na senha.</span>
            <button type="submit" className="pri" disabled={saving}>
              {saving ? "Cadastrando…" : "Cadastrar usuário"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
