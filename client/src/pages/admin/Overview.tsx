import { Link } from "react-router";
import type { Overview as Counts } from "../../../../shared/types";
import { useStore } from "../../store";

export function Overview({ counts }: { counts: Counts | null }) {
  const { subjects, books } = useStore();
  const noBook = subjects.filter((s) => !s.bookId).length;
  const noNotes = subjects.filter((s) => !s.notes.length).length;
  const tasks = [
    { count: counts?.unread, one: "unread message", many: "unread messages", to: "/admin/messages", action: "Read messages" },
    { count: noBook, one: "subject has no book", many: "subjects have no book", to: "/admin/subjects?show=no-book", action: "Add books" },
    { count: noNotes, one: "subject has no notes", many: "subjects have no notes", to: "/admin/subjects?show=no-notes", action: "Add notes" },
  ];
  const totals = [
    ["Subjects", subjects.length],
    ["Books", books.size],
    ["Notes", subjects.reduce((sum, s) => sum + s.notes.length, 0)],
    ["Students", counts?.students],
  ] as const;
  return (
    <>
      <h1>Overview</h1>
      <dl className="totals">{totals.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "–"}</dd></div>)}</dl>
      <h2>To do</h2>
      <ul className="rows">
        {tasks.map((t) => (
          <li key={t.to}>
            <div><strong>{t.count ?? "–"}</strong> {t.count === 1 ? t.one : t.many}</div>
            {!!t.count && <Link className="button quiet" to={t.to}>{t.action}</Link>}
          </li>
        ))}
      </ul>
    </>
  );
}
