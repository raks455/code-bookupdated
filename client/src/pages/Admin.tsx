import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { MAX_NOTE_BYTES, PROGRAMS, type AdminBook, type Message, type Program } from "../../../shared/types";
import { api } from "../api";
import { useStore } from "../store";
import { ErrorText, formValues, useAction, useTitle } from "../ui";

/** Loads a list from the API and keeps it until refresh() is called. */
function useList<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => setItems(await api<T[]>("GET", path)), [path]);
  useEffect(() => {
    refresh().catch((e: Error) => setError(e.message));
  }, [refresh]);
  return { items, error, refresh };
}

function SubjectSelect({ value, onChange }: { value?: string; onChange?(id: string): void }) {
  const { subjects } = useStore();
  return (
    <div>
      <label htmlFor="subject">Subject</label>
      <select id="subject" name="subjectId" required value={value} defaultValue={onChange ? undefined : ""} onChange={(e) => onChange?.(e.target.value)}>
        <option value="">Choose a subject</option>
        {(Object.keys(PROGRAMS) as Program[]).flatMap((p) => Array.from({ length: 8 }, (_, i) => (
          <optgroup key={p + i} label={`${PROGRAMS[p].name}, semester ${i + 1}`}>
            {subjects.filter((s) => s.program === p && s.semester === i + 1).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </optgroup>
        )))}
      </select>
    </div>
  );
}

function Notes() {
  const { subjects, reload } = useStore();
  const { busy, error, run } = useAction();
  const removal = useAction();
  const [kind, setKind] = useState<"file" | "link">("file");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const { subjectId = "", title = "", url } = formValues(e);
    const file = new FormData(form).get("file");
    const added = await run(async () => {
      if (kind === "link") await api("POST", "/admin/notes/link", { subjectId, title, url });
      else if (file instanceof File) {
        if (file.size > MAX_NOTE_BYTES) throw new Error("That file is larger than 4 MB. Put it on Google Drive and add it as a link.");
        await api("POST", `/admin/notes/file?${new URLSearchParams({ subjectId, title })}`, file);
      }
      await reload();
    });
    if (added) form.reset();
  };

  const notes = subjects.flatMap((s) => s.notes.map((n) => ({ ...n, subject: s })));
  return (
    <>
      <section>
        <h2>Add notes</h2>
        <form className="fields" onSubmit={submit}>
          <SubjectSelect />
          <div><label htmlFor="title">Title</label><input id="title" name="title" maxLength={150} placeholder="Unit 1: Sets and relations" required /></div>
          <div>
            <label htmlFor="kind">Type</label>
            <select id="kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="file">PDF, up to 4 MB</option>
              <option value="link">Link to another site</option>
            </select>
          </div>
          {kind === "file"
            ? <div key="file"><label htmlFor="file">PDF</label><input id="file" name="file" type="file" accept="application/pdf" required /></div>
            : <div key="link"><label htmlFor="url">Link</label><input id="url" name="url" type="url" placeholder="https://" required /></div>}
          {error && <ErrorText>{error}</ErrorText>}
          <button className="button" disabled={busy}>{busy ? "Adding…" : "Add notes"}</button>
        </form>
      </section>
      <section>
        <h2>All notes</h2>
        {removal.error && <ErrorText>{removal.error}</ErrorText>}
        {!notes.length && <p>No notes yet.</p>}
        <ul className="rows">
          {notes.map((n) => (
            <li key={n.id}>
              <div><a href={n.url} target="_blank" rel="noopener">{n.title}</a><br /><span>{n.subject.name}, {PROGRAMS[n.subject.program].name} semester {n.subject.semester}</span></div>
              <button className="button danger" disabled={removal.busy} onClick={() => confirm(`Delete “${n.title}”?`) && removal.run(async () => { await api("DELETE", `/admin/notes/${n.id}`); await reload(); })}>Delete</button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Books() {
  const { subjects, reload } = useStore();
  const { items: books, error: loadError, refresh } = useList<AdminBook>("/admin/books");
  const form = useAction();
  const assign = useAction();
  const removal = useAction();
  const [editing, setEditing] = useState<AdminBook | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const update = () => Promise.all([refresh(), reload()]);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    const element = e.currentTarget;
    const { title, author, cover, freeUrl } = formValues(e);
    const body = { title, author, cover: cover || null, freeUrl: freeUrl || null };
    const saved = await form.run(async () => {
      await (editing ? api("PUT", `/admin/books/${editing.id}`, body) : api("POST", "/admin/books", body));
      await update();
    });
    if (saved) {
      element.reset();
      setEditing(null);
    }
  };

  if (loadError) return <ErrorText>{loadError}</ErrorText>;
  if (!books) return <p role="status">Loading books…</p>;
  const subject = subjects.find((s) => s.id === subjectId);
  return (
    <>
      <section>
        <h2>Set a subject’s book</h2>
        <div className="fields">
          <SubjectSelect value={subjectId} onChange={setSubjectId} />
          <div>
            <label htmlFor="book">Book</label>
            <select id="book" disabled={!subject || assign.busy} value={subject?.bookId ?? ""} onChange={(e) => {
              const bookId = e.target.value || null;
              void assign.run(async () => { await api("PUT", `/admin/subjects/${subjectId}/book`, { bookId }); await reload(); });
            }}>
              <option value="">No book</option>
              {books.map((b) => <option key={b.id} value={b.id}>{b.title}, {b.author}</option>)}
            </select>
          </div>
          {assign.error && <ErrorText>{assign.error}</ErrorText>}
          <p>Changes save as soon as you pick a book.</p>
        </div>
      </section>
      <section id="book-form">
        <h2>{editing ? "Edit book" : "Add a book"}</h2>
        <form className="fields" key={editing?.id} onSubmit={save}>
          <div><label htmlFor="title">Title</label><input id="title" name="title" maxLength={200} defaultValue={editing?.title} required /></div>
          <div><label htmlFor="author">Author</label><input id="author" name="author" maxLength={200} defaultValue={editing?.author} required /></div>
          <div><label htmlFor="cover">Cover image link (optional)</label><input id="cover" name="cover" defaultValue={editing?.cover ?? ""} placeholder="https://" /></div>
          <div><label htmlFor="freeUrl">Free, legal reading link (optional)</label><input id="freeUrl" name="freeUrl" type="url" defaultValue={editing?.freeUrl ?? ""} placeholder="https://" /></div>
          {form.error && <ErrorText>{form.error}</ErrorText>}
          <div className="actions">
            <button className="button" disabled={form.busy}>{editing ? "Save changes" : "Add book"}</button>
            {editing && <button type="button" className="button quiet" onClick={() => setEditing(null)}>Cancel</button>}
          </div>
        </form>
      </section>
      <section>
        <h2>All books</h2>
        {removal.error && <ErrorText>{removal.error}</ErrorText>}
        <ul className="rows">
          {books.map((b) => (
            <li key={b.id}>
              <div>{b.title}<br /><span>{b.author}</span></div>
              <div className="actions">
                <button className="button quiet" onClick={() => { setEditing(b); document.getElementById("book-form")?.scrollIntoView(); }}>Edit</button>
                <button className="button danger" disabled={removal.busy} onClick={() => confirm(`Delete “${b.title}”? Subjects using it will have no book.`) && removal.run(async () => { await api("DELETE", `/admin/books/${b.id}`); if (editing?.id === b.id) setEditing(null); await update(); })}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Messages() {
  const { items, error, refresh } = useList<Message>("/admin/messages");
  const removal = useAction();
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!items) return <p role="status">Loading messages…</p>;
  return (
    <section>
      <h2>Messages</h2>
      {removal.error && <ErrorText>{removal.error}</ErrorText>}
      {!items.length && <p>No messages yet.</p>}
      <ul className="rows">
        {items.map((m) => (
          <li key={m.id}>
            <div>{m.name}, <a href={`mailto:${m.email}`}>{m.email}</a><br /><time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString()}</time><p>{m.message}</p></div>
            <button className="button danger" disabled={removal.busy} onClick={() => confirm("Delete this message?") && removal.run(async () => { await api("DELETE", `/admin/messages/${m.id}`); await refresh(); })}>Delete</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TABS = { Notes, Books, Messages };

export function Admin() {
  useTitle("Admin | CodeBook");
  const { user } = useStore().session;
  const [tab, setTab] = useState<keyof typeof TABS>("Notes");
  if (!user) return <Navigate to="/login" state={{ from: "/admin" }} replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  const Tab = TABS[tab];
  return (
    <main id="main" className="band plain">
      <h1>Admin</h1>
      <div className="tabs">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}</div>
      <Tab />
    </main>
  );
}
