import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Book, Catalogue, Session, Subject } from "../../shared/types";
import { api } from "./api";

interface Store {
  subjects: Subject[];
  books: Map<string, Book>;
  session: Session;
  setSession(session: Session): void;
  /** Fetches the catalogue again after an admin changes it. */
  reload(): Promise<void>;
}

const Context = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error("useStore needs a StoreProvider");
  return store;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);

  const reload = useCallback(async () => setCatalogue(await api<Catalogue>("GET", "/catalogue")), []);
  const start = useCallback(() => {
    setError("");
    Promise.all([reload(), api<Session>("GET", "/session").then(setSession)]).catch((e: Error) => setError(e.message));
  }, [reload]);

  useEffect(() => {
    start();
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, [start]);

  const books = useMemo(() => new Map(catalogue?.books.map((b) => [b.id, b])), [catalogue]);
  const store = useMemo(
    () => catalogue && session && { subjects: catalogue.subjects, books, session, setSession, reload },
    [catalogue, books, session, reload],
  );

  if (store) return <Context value={store}>{children}</Context>;
  return (
    <main className="state band" role="status">
      <img src="/images/logo.svg" alt="" width="78" height="54" />
      {error ? <><p>{error}</p><button className="button" onClick={start}>Try again</button></>
        : <p>{slow ? "Waking up the library. This can take up to a minute." : "Loading CodeBook…"}</p>}
    </main>
  );
}
