import { useEffect, useState, type FormEvent } from "react";
import { useRevalidator } from "react-router";
import { AccountList } from "./AccountList";
import type { PanelApi } from "../../src/client";
import type { UserList } from "../../src/users";
import { passwordLengthText, passwordLimits } from "../../src/password-policy";
import { Field } from "../ui/Fields";

export type UsersApi = Pick<PanelApi, "listUsers" | "createUser" | "changeProfile">;
type Props = { api: UsersApi };

export function Users({ api }: Props) {
  const { revalidate } = useRevalidator();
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

  async function save(action: () => Promise<UserList | null>, success: string) {
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await action();
      if (!result) {
        await revalidate();
        return;
      }
      setList(result);
      setMessage(success);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao salvar.");
      setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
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
    void save(async () => {
      const result = await api.createUser({
        name: String(fields.get("name")),
        email: String(fields.get("email")),
        password,
      });
      form.reset();
      return result;
    }, "Usuário cadastrado.");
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
      <h3>Usuários cadastrados</h3>
      <AccountList
        users={list.users}
        disabled={saving}
        onChange={(profile) => save(() => api.changeProfile(profile), "Perfil atualizado.")}
      />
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
      <form onSubmit={submit}>
        <h3>Novo usuário</h3>
        <div className="account-fields">
          <Field l="Nome">
            <input name="name" required maxLength={100} pattern=".*\S.*" autoComplete="off" />
          </Field>
          <Field l="E-mail">
            <input name="email" type="email" required autoComplete="off" />
          </Field>
          <Field l="Senha temporária">
            <input
              type="password"
              name="password"
              required
              {...passwordLimits}
              autoComplete="new-password"
            />
          </Field>
          <Field l="Confirme a senha temporária">
            <input
              type="password"
              name="confirmation"
              required
              {...passwordLimits}
              autoComplete="new-password"
            />
          </Field>
        </div>
        <div className="row settings-heading">
          <span className="small muted">
            Use {passwordLengthText}. A troca será obrigatória no primeiro acesso.
          </span>
          <button type="submit" className="pri" disabled={saving}>
            Cadastrar usuário
          </button>
        </div>
      </form>
    </>
  );
}
