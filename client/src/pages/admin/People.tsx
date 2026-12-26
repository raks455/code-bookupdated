import { useState } from "react";
import type { Member } from "../../../../shared/types";
import { api } from "../../api";
import { ErrorText } from "../../ui";
import { ConfirmButton, day, Dialog, includes, SearchBox, useList } from "./shared";

export function People({ onChange }: { onChange(): Promise<unknown> }) {
  const { items, error, refresh } = useList<Member>("/admin/users");
  const [query, setQuery] = useState("");
  const [reset, setReset] = useState<{ member: Member; password: string } | null>(null);
  const list = items?.filter((u) => includes(query, u.name, u.email));
  return (
    <>
      <h1>People</h1>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="filters"><SearchBox label="Search by name or email" value={query} onChange={setQuery} /></div>
      <p role="status">{list ? `${list.length} ${list.length === 1 ? "account" : "accounts"}` : !error && "Loading accounts…"}</p>
      <ul className="rows">
        {list?.map((u) => (
          <li key={u.id}>
            <div>
              <h3>{u.name}{u.role === "admin" && <span className="tag"> Admin</span>}</h3>
              <span>{u.email}</span>
              <p>Joined {day(u.joined)}, {u.saved} saved {u.saved === 1 ? "book" : "books"}</p>
            </div>
            {u.role !== "admin" && (
              <div className="actions">
                <ConfirmButton label="Reset password" name={`for ${u.name}`} title={`Reset ${u.name}’s password?`} confirm="Reset password" action={async () => setReset({ member: u, ...(await api<{ password: string }>("POST", `/admin/users/${u.id}/password`)) })}>
                  Their current password stops working and they are logged out everywhere. You’ll get a new password to send them.
                </ConfirmButton>
                <ConfirmButton label="Delete" name={u.name} title={`Delete ${u.name}’s account?`} confirm="Delete account" action={async () => { await api("DELETE", `/admin/users/${u.id}`); await Promise.all([refresh(), onChange()]); }}>
                  Their account and saved books can’t be recovered.
                </ConfirmButton>
              </div>
            )}
          </li>
        ))}
      </ul>
      {reset && (
        <Dialog title="Password reset" onClose={() => setReset(null)}>
          <p>Send this to {reset.member.email}. It won’t be shown again.</p>
          <p><output className="secret">{reset.password}</output></p>
          <p>Ask them to change it on their Account page.</p>
          <div className="actions"><button className="button" onClick={() => setReset(null)}>Done</button></div>
        </Dialog>
      )}
    </>
  );
}
