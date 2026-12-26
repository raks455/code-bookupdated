import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Book, Note, Session } from "../../shared/types";
import { api } from "./api";
import { useStore } from "./store";

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/** Runs an async action while tracking whether it is busy and what went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export const formValues = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
};

export const ErrorText = ({ children }: { children: string }) => <p className="error" role="alert">{children}</p>;

export function NoteLinks({ notes }: { notes: Note[] }) {
  if (!notes.length) return null;
  return (
    <ul className="notes">
      {notes.map((n) => <li key={n.id}><a href={n.url} target="_blank" rel="noopener">Notes: {n.title}</a></li>)}
    </ul>
  );
}

function SaveButton({ book }: { book: Book }) {
  const { session, setSession } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { busy, error, run } = useAction();
  const saved = session.saved.includes(book.id);
  const toggle = () => {
    if (!session.user) return navigate("/login", { state: { from: pathname } });
    void run(async () => setSession(await api<Session>(saved ? "DELETE" : "PUT", `/saved/${book.id}`)));
  };
  return (
    <button className="save" onClick={toggle} disabled={busy} aria-pressed={saved} aria-label={`Save ${book.title}`} title={error || (saved ? "Remove from saved books" : "Save this book")}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z" /></svg>
    </button>
  );
}

interface CardProps {
  book: Book;
  heading: string;
  elective?: boolean;
  notes?: Note[];
  id?: string;
  target?: boolean;
}

export function BookCard({ book, heading, elective, notes = [], id, target }: CardProps) {
  const { link } = book;
  return (
    <li className={target ? "card target" : "card"} id={id}>
      <div className="cover">
        {book.cover
          ? <img src={/^https?:/.test(book.cover) ? book.cover : `/images/${book.cover}`} alt="" loading="lazy" />
          : <div className="title-only">{book.title}</div>}
        <SaveButton book={book} />
      </div>
      <h3>{heading}</h3>
      {elective && <span className="tag">Elective</span>}
      <p>{heading !== book.title && <>{book.title}<br /></>}<span>{book.author}</span></p>
      <NoteLinks notes={notes} />
      {link
        ? <a className={link.free ? "button free" : "button"} href={link.url} target="_blank" rel="noopener" aria-label={`${link.label}: ${book.title}`}>{link.label}</a>
        : <span className="unavailable">Not available online</span>}
    </li>
  );
}
