import type { ProfileChange } from "../../src/profiles";
import type { UserList } from "../../src/users";

type Props = UserList & {
  disabled: boolean;
  onChange: (profile: ProfileChange) => void;
};

export function AccountList({ users, disabled, onChange }: Props) {
  const singleAdmin = users.filter((user) => user.admin).length === 1;
  return (
    <ul className="account-list">
      {users.map(({ name, email, admin }) => {
        const locked = admin && singleAdmin;
        return (
          <li key={email}>
            <div>
              <strong>{name}</strong>
              <div className="small muted">{email}</div>
              {locked && <div className="small muted">Único administrador</div>}
            </div>
            <select
              className="account-role"
              aria-label={`Perfil de ${email}`}
              value={admin ? "admin" : "editor"}
              disabled={disabled || locked}
              onChange={(event) => {
                const nextAdmin = event.target.value === "admin";
                const role = nextAdmin ? "Administrador" : "Editor";
                if (confirm(`Alterar o perfil de ${email} para ${role}?`))
                  onChange({ email, admin: nextAdmin });
              }}
            >
              <option value="editor">Editor</option>
              <option value="admin">Administrador</option>
            </select>
          </li>
        );
      })}
    </ul>
  );
}
