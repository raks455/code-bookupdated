import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { PROGRAMS, type Program } from "../../../shared/types";
import { api } from "../api";
import { matches, ORDINALS } from "../search";
import { useStore } from "../store";
import { ErrorText, formValues, useAction, useTitle } from "../ui";

const SHELVES = [
  ["java.jpg", "cover.png", "networksecurity.jpg", "cloudcomputing.jpg"],
  ["math2.jpg", "embeddedsystem.jpg", "mp.jpg", "principle.png"],
];
const LIMIT = 6;

const ABOUT: Record<Program, string> = {
  csit: "The four-year Bachelor of Science in Computer Science and Information Technology gives students a broad education in computing. Alongside lectures it includes a substantial amount of practical and project work, so students learn the ideas behind computer science and use them on real problems. In Nepal, 57 colleges offer it.",
  bitm: "The Bachelor of Information Technology Management is the Faculty of Management’s four-year IT degree for students admitted from 2025, in place of BIM. Its 126 credit hours join computing subjects such as cyber security, data mining and cloud computing with accounting, finance and marketing.",
  bim: "The Bachelor in Information Management is a four-year degree from the Faculty of Management that combines information technology with management. It runs by semester over 126 credit hours and teaches students to use information systems in business and administration. It continues for students admitted before 2025.",
};

const AUDIENCE = [
  ["stu.jpg", "Students", "Find the right book for each subject without hunting for it."],
  ["teacher.avif", "Teachers", "Look up reference books for core subjects and electives."],
  ["comm.jpg", "Community", "Anyone near a school or college can use the library too."],
];

function Search() {
  const { subjects, books } = useStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const found = query.trim() ? subjects.filter((s) => matches(query, s, books.get(s.bookId ?? ""))) : [];
  const address = (s: (typeof found)[number]) => `${PROGRAMS[s.program].path}#${s.id}`;
  const status = !query.trim() ? ""
    : !found.length ? "Nothing matches that. Try a subject, title or author."
    : found.length > LIMIT ? `Showing ${LIMIT} of ${found.length} matches. Keep typing to narrow it down.`
    : `${found.length} ${found.length === 1 ? "match" : "matches"}`;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (found[0]) navigate(address(found[0]));
  };
  return (
    <form id="home-search" role="search" onSubmit={submit}>
      <label htmlFor="search">Search by subject, title or author</label>
      <input id="search" type="search" placeholder="Try “operating system”" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      {found.length > 0 && (
        <ul id="results">
          {found.slice(0, LIMIT).map((s) => (
            <li key={s.id}>
              <Link to={address(s)}>
                <strong>{s.name}</strong>
                <span>{PROGRAMS[s.program].name}, semester {s.semester}{s.bookId ? "" : ", no book listed yet"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p id="status" role="status">{status}</p>
    </form>
  );
}

function Contact() {
  const { user } = useStore().session;
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const values = formValues(e);
    setSent(false);
    if (await run(() => api("POST", "/messages", values))) {
      form.reset();
      setSent(true);
    }
  };
  return (
    <section className="band contact" id="contact">
      <div>
        <h2>Contact us</h2>
        <p>Found a broken link, or have a book to suggest? Tell us.</p>
        <p><a href="mailto:codebook23@gmail.com">codebook23@gmail.com</a><br /><a href="tel:+9779800034023">9800034023</a></p>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <input id="name" name="name" autoComplete="name" maxLength={80} defaultValue={user?.name} required />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={user?.email} required />
        <label htmlFor="message">Message</label>
        <textarea id="message" name="message" rows={5} maxLength={5000} required />
        {error && <ErrorText>{error}</ErrorText>}
        <button className="button" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
        <p id="sent" role="status">{sent && "Thanks, your message was sent."}</p>
      </form>
    </section>
  );
}

export function Home() {
  useTitle("CodeBook: books for BSc CSIT, BITM and BIM students");
  return (
    <main id="main">
      <section className="hero band">
        <div>
          <h1>Find the book for every subject</h1>
          <p>Textbooks and notes for BSc CSIT, BITM and BIM at Tribhuvan University, arranged by semester.</p>
          <Search />
        </div>
        <div className="shelves" aria-hidden="true">
          {SHELVES.map((covers) => <div className="shelf" key={covers[0]}>{covers.map((c) => <img key={c} src={`/images/${c}`} alt="" />)}</div>)}
        </div>
      </section>

      <section className="band" id="about">
        <h2>Choose your program</h2>
        <div className="programs">
          {(Object.keys(PROGRAMS) as Program[]).map((key) => {
            const { name, path } = PROGRAMS[key];
            return (
              <article key={key}>
                <h3>{name}</h3>
                <p>{ABOUT[key]}</p>
                <h4>Go to semester</h4>
                <nav className="numbers" aria-label={`${name} semesters`}>
                  {ORDINALS.map((o, i) => <Link key={o} to={`${path}#semester-${i + 1}`} aria-label={`${o} semester`}>{i + 1}</Link>)}
                </nav>
                <Link className="button" to={path}>See all {name} books</Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="band audience">
        <h2>Who it’s for</h2>
        <ul>{AUDIENCE.map(([image, title, about]) => <li key={title}><img src={`/images/${image}`} alt="" loading="lazy" /><h3>{title}</h3><p>{about}</p></li>)}</ul>
      </section>

      <Contact />
    </main>
  );
}
