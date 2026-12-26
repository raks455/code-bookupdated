import { useState } from "react";
import { Link, useLocation } from "react-router";
import { PROGRAMS, readable, type Program, type Subject } from "../../../shared/types";
import { matches, ORDINALS } from "../search";
import { useStore } from "../store";
import { BookCard, NoteLinks, useTitle } from "../ui";

const INTRO: Record<Program, string> = {
  csit: "The 2079 syllabus, with every core subject and elective.",
  bitm: "The syllabus for students admitted from 2025, when BITM took the place of BIM.",
  bim: "The syllabus for students admitted before 2025. Newer students follow BITM.",
};

export function ProgramPage({ program }: { program: Program }) {
  const { name } = PROGRAMS[program];
  useTitle(`${name} books by semester | CodeBook`);
  const { subjects, books } = useStore();
  const { hash } = useLocation();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const bookOf = (s: Subject) => (s.bookId ? books.get(s.bookId) : undefined);
  const mine = subjects.filter((s) => s.program === program);
  const shown = mine.filter((s) =>
    matches(query, s, bookOf(s)) &&
    (filter === "all" ||
      (filter === "free" && (bookOf(s)?.link?.free || s.notes.some((n) => readable(n.url)))) ||
      (filter === "notes" && s.notes.length > 0) ||
      (filter === "core" && !s.elective) ||
      (filter === "elective" && s.elective)));
  const semesters = ORDINALS.map((ordinal, i) => ({ ordinal, id: `semester-${i + 1}`, list: shown.filter((s) => s.semester === i + 1) }));
  const isTarget = (s: Subject) => hash === `#${s.id}`;

  return (
    <main id="main">
      <section className="intro band">
        <h1>{name} books</h1>
        <p>{INTRO[program]} “Read here” opens a book or notes on this site: click a page to turn it. Other notes open on the sites of the people who made them.</p>
        <form id="tools" role="search" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label htmlFor="search">Search {name}</label>
            <input id="search" type="search" placeholder="Subject, title or author" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div>
            <label htmlFor="filter">Show</label>
            <select id="filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All subjects</option>
              <option value="free">Free to read</option>
              <option value="notes">With notes</option>
              <option value="core">Core subjects</option>
              <option value="elective">Electives</option>
            </select>
          </div>
          <p id="status" role="status">{shown.length < mine.length ? `${shown.length} of ${mine.length} subjects` : `${mine.length} subjects`}</p>
        </form>
      </section>

      <nav id="semesters" className="band" aria-label="Semesters">
        {semesters.map(({ ordinal, id, list }, i) => list.length
          ? <Link key={id} to={`#${id}`} aria-label={`${ordinal} semester`}>Sem {i + 1}</Link>
          : <a key={id} aria-disabled="true">Sem {i + 1}</a>)}
      </nav>

      <div id="catalogue" className="band">
        {!shown.length && <p className="empty">No subject or book matches that. Try a shorter word, or set the filter back to all subjects.</p>}
        {semesters.filter(({ list }) => list.length).map(({ ordinal, id, list }) => {
          const pending = list.filter((s) => !bookOf(s));
          return (
            <section className="semester" id={id} key={id}>
              <h2>{ordinal} semester</h2>
              {pending.length < list.length && (
                <ul className="cards">
                  {list.map((s) => {
                    const book = bookOf(s);
                    return book && <BookCard key={s.id} id={s.id} book={book} heading={s.name} code={s.code} elective={s.elective} notes={s.notes} target={isTarget(s)} />;
                  })}
                </ul>
              )}
              {pending.length > 0 && (
                <div className="pending">
                  <h3>No book listed yet</h3>
                  <ul>{pending.map((s) => <li key={s.id} id={s.id} className={isTarget(s) ? "target" : undefined}>{s.name}{(s.code || s.elective) && <span> ({[s.code, s.elective && "elective"].filter(Boolean).join(", ")})</span>}<NoteLinks notes={s.notes} /></li>)}</ul>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
