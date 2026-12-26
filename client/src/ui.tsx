import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { readable, type Book, type Note, type Session } from "../../shared/types";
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
  const here = notes.filter((n) => readable(n.url));
  const elsewhere = notes.filter((n) => !readable(n.url));
  return (
    <>
      {here.length > 0 && (
        <div className="notes here">
          <h4>Read here</h4>
          <ul>{here.map((n) => <li key={n.id}><Link to={`/read/note/${n.id}`}>{n.title}</Link></li>)}</ul>
        </div>
      )}
      {elsewhere.length > 0 && (
        <div className="notes">
          <h4>Notes on other sites</h4>
          <ul>{elsewhere.map((n) => <li key={n.id}><a href={n.url} target="_blank" rel="noopener">{n.title}</a></li>)}</ul>
        </div>
      )}
    </>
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

export function Cover({ title, cover }: { title: string; cover: string | null }) {
  if (!cover) return <div className="title-only">{title}</div>;
  return <img src={/^https?:/.test(cover) ? cover : `/images/${cover}`} alt="" loading="lazy" />;
}

interface CardProps {
  book: Book;
  heading: string;
  code?: string | null;
  elective?: boolean;
  notes?: Note[];
  id?: string;
  target?: boolean;
}

export function BookCard({ book, heading, code, elective, notes = [], id, target }: CardProps) {
  const { link } = book;
  const { pathname } = useLocation();
  return (
    <li className={target ? "card target" : "card"} id={id}>
      <div className="cover">
        <Cover title={book.title} cover={book.cover} />
        <SaveButton book={book} />
      </div>
      <h3>{heading}</h3>
      {(code || elective) && <span className="tag">{[code, elective && "Elective"].filter(Boolean).join(", ")}</span>}
      <p>{heading !== book.title && <>{book.title}<br /></>}<span>{book.author}</span></p>
      <NoteLinks notes={notes} />
      {link && readable(link.url)
        ? <Link className="button free" to={`/read/book/${book.id}`} state={{ from: id ? `${pathname}#${id}` : pathname }} aria-label={`Read here: ${book.title}`}>Read here</Link>
        : link ? <a className={link.free ? "button free" : "button"} href={link.url} target="_blank" rel="noopener" aria-label={`${link.label}: ${book.title}`}>{link.label}</a>
        : <span className="unavailable">Not available online</span>}
    </li>
  );
}
