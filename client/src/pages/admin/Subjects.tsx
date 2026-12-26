import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { MAX_NOTE_BYTES, PROGRAMS, type Program, type Subject, type SubjectInput } from "../../../../shared/types";
import { api } from "../../api";
import { useStore } from "../../store";
import { ErrorText, formValues, useAction } from "../../ui";
import { ConfirmButton, Dialog, includes, SearchBox } from "./shared";

function SubjectDialog({ subject, onClose }: { subject: Subject | null; onClose(): void }) {
  const { reload } = useStore();
  const { busy, error, run } = useAction();
  const save = async (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e);
    const body: SubjectInput = { program: v.program as Program, semester: Number(v.semester), name: v.name ?? "", code: v.code || null, elective: v.elective === "on" };
    const saved = await run(async () => {
      await (subject ? api("PUT", `/admin/subjects/${subject.id}`, body) : api("POST", "/admin/subjects", body));
      await reload();
    });
    if (saved) onClose();
  };
  return (
    <Dialog title={subject ? "Edit subject" : "Add a subject"} onClose={onClose}>
      <form className="fields" onSubmit={save}>
        <div><label htmlFor="name">Name</label><input id="name" name="name" maxLength={150} defaultValue={subject?.name} required /></div>
        <div><label htmlFor="code">Course code (optional)</label><input id="code" name="code" maxLength={20} defaultValue={subject?.code ?? ""} placeholder="CSC114" /></div>
        <div>
          <label htmlFor="program">Program</label>
          <select id="program" name="program" defaultValue={subject?.program}>{Object.entries(PROGRAMS).map(([key, p]) => <option key={key} value={key}>{p.name}</option>)}</select>
        </div>
        <div>
          <label htmlFor="semester">Semester</label>
          <select id="semester" name="semester" defaultValue={subject?.semester}>{Array.from({ length: 8 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
        </div>
        <label className="check"><input type="checkbox" name="elective" defaultChecked={subject?.elective} /> Elective</label>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button className="button" disabled={busy}>{subject ? "Save changes" : "Add subject"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function NoteDialog({ subject, onClose }: { subject: Subject; onClose(): void }) {
  const { reload } = useStore();
  const { busy, error, run } = useAction();
  const [kind, setKind] = useState<"file" | "link">("file");
  const add = async (e: FormEvent<HTMLFormElement>) => {
    const file = new FormData(e.currentTarget).get("file");
    const { title = "", url } = formValues(e);
    const added = await run(async () => {
      if (kind === "link") await api("POST", "/admin/notes/link", { subjectId: subject.id, title, url });
      else if (file instanceof File) {
        if (file.size > MAX_NOTE_BYTES) throw new Error("That file is larger than 4 MB. Put it on Google Drive and add it as a link.");
        await api("POST", `/admin/notes/file?${new URLSearchParams({ subjectId: subject.id, title })}`, file);
      }
      await reload();
    });
    if (added) onClose();
  };
  return (
    <Dialog title={`Add notes to ${subject.name}`} onClose={onClose}>
      <form className="fields" onSubmit={add}>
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
        <p>Upload only notes you wrote or have permission to share. For anyone else’s, add a link.</p>
        {error && <ErrorText>{error}</ErrorText>}
        <div className="actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button className="button" disabled={busy}>{busy ? "Adding…" : "Add notes"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function SubjectRow({ subject: s, onEdit, onAddNote }: { subject: Subject; onEdit(): void; onAddNote(): void }) {
  const { books, reload } = useStore();
  const assign = useAction();
  return (
    <li className="subject">
      <div>
        <h3>{s.name}</h3>
        <span>{PROGRAMS[s.program].name}, semester {s.semester}{s.elective && ", elective"}{s.code && `, ${s.code}`}</span>
      </div>
      <div className="actions">
        <button className="button quiet" aria-label={`Edit ${s.name}`} onClick={onEdit}>Edit</button>
        <ConfirmButton label="Delete" name={s.name} title={`Delete ${s.name}?`} confirm="Delete subject" action={async () => { await api("DELETE", `/admin/subjects/${s.id}`); await reload(); }}>
          Its {s.notes.length === 1 ? "note" : `${s.notes.length} notes`} will be deleted too. The book stays in your library.
        </ConfirmButton>
      </div>
      <div>
        <label htmlFor={`book-${s.id}`}>Book</label>
        <select id={`book-${s.id}`} value={s.bookId ?? ""} disabled={assign.busy} onChange={(e) => {
          const bookId = e.target.value || null;
          void assign.run(async () => { await api("PUT", `/admin/subjects/${s.id}/book`, { bookId }); await reload(); });
        }}>
          <option value="">No book</option>
          {[...books.values()].map((b) => <option key={b.id} value={b.id}>{b.title}, {b.author}</option>)}
        </select>
        {assign.error && <ErrorText>{assign.error}</ErrorText>}
      </div>
      <div>
        <h4>Notes</h4>
        <ul>
          {s.notes.map((n) => (
            <li key={n.id}>
              <a href={n.url} target="_blank" rel="noopener">{n.title}</a>
              <ConfirmButton label="Delete" name={n.title} title="Delete these notes?" confirm="Delete notes" action={async () => { await api("DELETE", `/admin/notes/${n.id}`); await reload(); }}>
                “{n.title}” will be removed from {s.name}.
              </ConfirmButton>
            </li>
          ))}
        </ul>
        <button className="button quiet" aria-label={`Add notes to ${s.name}`} onClick={onAddNote}>Add notes</button>
      </div>
    </li>
  );
}

export function Subjects() {
  const { subjects } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Subject | "new" | null>(null);
  const [noting, setNoting] = useState<Subject | null>(null);
  // Kept in the address so a refresh or a link from Overview opens the same view.
  const show = params.get("show") ?? "";
  const place = params.get("in") ?? (show ? "" : "csit-1");
  const set = (key: string, value: string) => setParams((p) => {
    const next = new URLSearchParams(p);
    next.set(key, value);
    return next;
  }, { replace: true });

  const list = subjects.filter((s) =>
    (query.trim() ? includes(query, s.name) : !place || place === `${s.program}-${s.semester}`) &&
    (show !== "no-book" || !s.bookId) &&
    (show !== "no-notes" || !s.notes.length));

  return (
    <>
      <div className="heading"><h1>Subjects and notes</h1><button className="button" onClick={() => setEditing("new")}>Add a subject</button></div>
      <div className="filters">
        <SearchBox label="Search all subjects" value={query} onChange={setQuery} />
        <div>
          <label htmlFor="place">Semester</label>
          <select id="place" value={place} disabled={!!query.trim()} onChange={(e) => set("in", e.target.value)}>
            <option value="">All semesters</option>
            {(Object.keys(PROGRAMS) as Program[]).map((p) => (
              <optgroup key={p} label={PROGRAMS[p].name}>{Array.from({ length: 8 }, (_, i) => <option key={i} value={`${p}-${i + 1}`}>{PROGRAMS[p].name}, semester {i + 1}</option>)}</optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="show">Show</label>
          <select id="show" value={show} onChange={(e) => set("show", e.target.value)}>
            <option value="">All subjects</option>
            <option value="no-book">Without a book</option>
            <option value="no-notes">Without notes</option>
          </select>
        </div>
      </div>
      <p role="status">{list.length} {list.length === 1 ? "subject" : "subjects"}</p>
      <ul className="rows">{list.map((s) => <SubjectRow key={s.id} subject={s} onEdit={() => setEditing(s)} onAddNote={() => setNoting(s)} />)}</ul>
      {editing && <SubjectDialog subject={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {noting && <NoteDialog subject={noting} onClose={() => setNoting(null)} />}
    </>
  );
}
