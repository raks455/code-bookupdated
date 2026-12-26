import { useState, type FormEvent } from "react";
import type { AdminBook } from "../../../../shared/types";
import { api } from "../../api";
import { useStore } from "../../store";
import { Cover, ErrorText, formValues, useAction } from "../../ui";
import { ConfirmButton, Dialog, includes, SearchBox, useList } from "./shared";

function BookDialog({ book, onSaved, onClose }: { book: AdminBook | null; onSaved(): Promise<unknown>; onClose(): void }) {
  const { busy, error, run } = useAction();
  const save = async (e: FormEvent<HTMLFormElement>) => {
    const { title, author, cover, freeUrl } = formValues(e);
    const body = { title, author, cover: cover || null, freeUrl: freeUrl || null };
    const saved = await run(async () => {
      await (book ? api("PUT", `/admin/books/${book.id}`, body) : api("POST", "/admin/books", body));
      await onSaved();
    });
    if (saved) onClose();
  };
  return (
    <Dialog title={book ? "Edit book" : "Add a book"} onClose={onClose}>
      <form className="fields" onSubmit={save}>
        <div><label htmlFor="title">Title</label><input id="title" name="title" maxLength={200} defaultValue={book?.title} required /></div>
        <div><label htmlFor="author">Author</label><input id="author" name="author" maxLength={200} defaultValue={book?.author} required /></div>
        <div><label htmlFor="cover">Cover image link (optional)</label><input id="cover" name="cover" defaultValue={book?.cover ?? ""} placeholder="https://" /></div>
        <div><label htmlFor="freeUrl">Free, legal reading link (optional)</label><input id="freeUrl" name="freeUrl" inputMode="url" defaultValue={book?.freeUrl ?? ""} placeholder="https://" /></div>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button className="button" disabled={busy}>{book ? "Save changes" : "Add book"}</button>
        </div>
      </form>
    </Dialog>
  );
}

export function Books() {
  const { subjects, reload } = useStore();
  const { items, error, refresh } = useList<AdminBook>("/admin/books");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminBook | "new" | null>(null);
  const update = () => Promise.all([refresh(), reload()]);
  const list = items?.filter((b) => includes(query, b.title, b.author));
  return (
    <>
      <div className="heading"><h1>Books</h1><button className="button" onClick={() => setEditing("new")}>Add a book</button></div>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="filters"><SearchBox label="Search books" value={query} onChange={setQuery} /></div>
      <p role="status">{list ? `${list.length} ${list.length === 1 ? "book" : "books"}` : !error && "Loading books…"}</p>
      <ul className="rows">
        {list?.map((b) => {
          const used = [...new Set(subjects.filter((s) => s.bookId === b.id).map((s) => s.name))];
          return (
            <li key={b.id} className="book">
              <Cover title={b.title} cover={b.cover} />
              <div>
                <h3>{b.title}</h3>
                <span>{b.author}</span>
                <p>{used.length ? `Used in ${used.join(", ")}` : "Not used in any subject yet"}{b.freeUrl && <>. <a href={b.freeUrl} target="_blank" rel="noopener">Free to read</a></>}</p>
              </div>
              <div className="actions">
                <button className="button quiet" aria-label={`Edit ${b.title}`} onClick={() => setEditing(b)}>Edit</button>
                <ConfirmButton label="Delete" name={b.title} title={`Delete ${b.title}?`} confirm="Delete book" action={async () => { await api("DELETE", `/admin/books/${b.id}`); await update(); }}>
                  {used.length ? `These subjects will have no book: ${used.join(", ")}.` : "No subject uses this book."} It also disappears from students’ saved books.
                </ConfirmButton>
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <BookDialog book={editing === "new" ? null : editing} onSaved={update} onClose={() => setEditing(null)} />}
    </>
  );
}
