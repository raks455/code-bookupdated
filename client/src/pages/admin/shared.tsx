import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../../api";
import { ErrorText, useAction } from "../../ui";

/** Loads a list from the API and keeps it until refresh() is called. */
export function useList<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => setItems(await api<T[]>("GET", path)), [path]);
  useEffect(() => {
    refresh().catch((e: Error) => setError(e.message));
  }, [refresh]);
  return { items, error, refresh };
}

/** A pop-up window. The browser handles focus, the Escape key and the backdrop. */
export function Dialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  );
}

interface ConfirmProps {
  label: string;
  /** Says what the button acts on, for screen readers. */
  name: string;
  title: string;
  children: ReactNode;
  confirm: string;
  action(): Promise<unknown>;
}

/** A button that explains what it will do and asks before doing it. */
export function ConfirmButton({ label, name, title, children, confirm, action }: ConfirmProps) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <>
      <button type="button" className="button danger" aria-label={`${label} ${name}`} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <p>{children}</p>
          {error && <ErrorText>{error}</ErrorText>}
          <div className="actions">
            <button type="button" className="button quiet" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="button danger" disabled={busy} onClick={async () => { if (await run(action)) setOpen(false); }}>{confirm}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange(value: string): void }) {
  return (
    <div className="search">
      <label htmlFor="admin-search">{label}</label>
      <input id="admin-search" type="search" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export const includes = (query: string, ...fields: string[]) => fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
export const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });
