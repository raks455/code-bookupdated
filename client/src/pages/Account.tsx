import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import type { Session } from "../../../shared/types";
import { api } from "../api";
import { useStore } from "../store";
import { ErrorText, formValues, useAction, useTitle } from "../ui";

export function Account() {
  useTitle("Account | CodeBook");
  const { session: { user }, setSession } = useStore();
  const logout = useAction();
  const change = useAction();
  const remove = useAction();
  const [changed, setChanged] = useState(false);
  if (!user) return <Navigate to="/login" replace />;

  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const values = formValues(e);
    setChanged(false);
    if (await change.run(() => api("PUT", "/account/password", values))) {
      form.reset();
      setChanged(true);
    }
  };
  const deleteAccount = (e: FormEvent<HTMLFormElement>) => {
    const values = formValues(e);
    if (confirm("Delete your account and saved books? This can’t be undone.")) {
      void remove.run(async () => setSession(await api<Session>("DELETE", "/account", values)));
    }
  };

  return (
    <main id="main" className="band plain">
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      <p><button className="button quiet" style={{ marginTop: 16 }} disabled={logout.busy} onClick={() => logout.run(async () => setSession(await api<Session>("POST", "/logout")))}>Log out</button></p>
      {logout.error && <ErrorText>{logout.error}</ErrorText>}

      <section>
        <h2>Change password</h2>
        <form className="fields" onSubmit={changePassword}>
          <div><label htmlFor="current">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required /></div>
          <div><label htmlFor="next">New password, at least 8 characters</label><input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required /></div>
          {change.error && <ErrorText>{change.error}</ErrorText>}
          <button className="button" disabled={change.busy}>Change password</button>
          <p role="status">{changed && "Password changed. Your other devices have been logged out."}</p>
        </form>
      </section>

      {user.role !== "admin" && (
        <section>
          <h2>Delete account</h2>
          <form className="fields" onSubmit={deleteAccount}>
            <div><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
            {remove.error && <ErrorText>{remove.error}</ErrorText>}
            <button className="button danger" disabled={remove.busy}>Delete account</button>
          </form>
        </section>
      )}
    </main>
  );
}
