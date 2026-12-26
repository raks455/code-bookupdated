import { Link, Navigate } from "react-router";
import { useStore } from "../store";
import { BookCard, useTitle } from "../ui";

export function Saved() {
  useTitle("Saved books | CodeBook");
  const { session, books } = useStore();
  if (!session.user) return <Navigate to="/login" state={{ from: "/saved" }} replace />;
  const saved = session.saved.flatMap((id) => books.get(id) ?? []);
  return (
    <main id="main" className="band plain">
      <h1>Saved books</h1>
      {saved.length
        ? <ul className="cards">{saved.map((b) => <BookCard key={b.id} book={b} heading={b.title} />)}</ul>
        : <p>Nothing saved yet. Open <Link to="/bsc-csit">BSc CSIT</Link>, <Link to="/bitm">BITM</Link> or <Link to="/bim">BIM</Link> and press the bookmark on a book to keep it here.</p>}
    </main>
  );
}
