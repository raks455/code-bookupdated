import type { FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";
import type { Session } from "../../../shared/types";
import { api } from "../api";
import { useStore } from "../store";
import { ErrorText, formValues, useAction, useTitle } from "../ui";

function useSignIn(path: "/login" | "/signup") {
  const { session, setSession } = useStore();
  const { state } = useLocation();
  const action = useAction();
  return {
    ...action,
    state,
    done: session.user ? <Navigate to={state?.from ?? "/saved"} replace /> : null,
    submit: (e: FormEvent<HTMLFormElement>) => {
      const values = formValues(e);
      void action.run(async () => setSession(await api<Session>("POST", path, values)));
    },
  };
}

export function Login() {
  useTitle("Log in | CodeBook");
  const { busy, error, submit, done, state } = useSignIn("/login");
  return done ?? (
    <main id="main" className="account band">
      <form onSubmit={submit}>
        <h1>Log in</h1>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <ErrorText>{error}</ErrorText>}
        <button className="button" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <p>New here? <Link to="/signup" state={state}>Create an account</Link> to save books.</p>
      </form>
    </main>
  );
}

export function Signup() {
  useTitle("Create an account | CodeBook");
  const { busy, error, submit, done, state } = useSignIn("/signup");
  return done ?? (
    <main id="main" className="account band">
      <form onSubmit={submit}>
        <h1>Create an account</h1>
        <label htmlFor="name">Name</label>
        <input id="name" name="name" autoComplete="name" maxLength={80} required />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} aria-describedby="hint" required />
        <small id="hint">At least 8 characters</small>
        {error && <ErrorText>{error}</ErrorText>}
        <button className="button" disabled={busy}>{busy ? "Creating…" : "Sign up"}</button>
        <p>Already have an account? <Link to="/login" state={state}>Log in</Link></p>
      </form>
    </main>
  );
}
