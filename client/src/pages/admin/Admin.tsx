import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router";
import type { Overview as Counts } from "../../../../shared/types";
import { api } from "../../api";
import { useStore } from "../../store";
import { useTitle } from "../../ui";
import { Books } from "./Books";
import { Messages } from "./Messages";
import { Overview } from "./Overview";
import { People } from "./People";
import { Subjects } from "./Subjects";

export default function Admin() {
  useTitle("Admin | CodeBook");
  const { user } = useStore().session;
  const { pathname } = useLocation();
  const [counts, setCounts] = useState<Counts | null>(null);
  const isAdmin = user?.role === "admin";
  const refresh = useCallback(async () => setCounts(await api<Counts>("GET", "/admin/overview")), []);
  useEffect(() => {
    // The counts are extra: each section reports its own loading errors.
    if (isAdmin) refresh().catch(() => setCounts(null));
  }, [isAdmin, pathname, refresh]);

  if (!user) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return (
    <main id="main" className="band admin">
      <nav aria-label="Admin">
        <NavLink to="/admin" end>Overview</NavLink>
        <NavLink to="/admin/subjects">Subjects and notes</NavLink>
        <NavLink to="/admin/books">Books</NavLink>
        <NavLink to="/admin/messages">Messages{!!counts?.unread && <span className="count" aria-label={`${counts.unread} unread`}>{counts.unread}</span>}</NavLink>
        <NavLink to="/admin/people">People</NavLink>
      </nav>
      <div>
        <Routes>
          <Route index element={<Overview counts={counts} />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="books" element={<Books />} />
          <Route path="messages" element={<Messages onChange={refresh} />} />
          <Route path="people" element={<People onChange={refresh} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    </main>
  );
}
