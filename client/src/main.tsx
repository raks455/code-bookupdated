import { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from "react-router";
import { Account } from "./pages/Account";
import { Home } from "./pages/Home";
import { Login, Signup } from "./pages/Login";
import { ProgramPage } from "./pages/ProgramPage";
import { Saved } from "./pages/Saved";
import { StoreProvider, useStore } from "./store";
import { useTitle } from "./ui";
import "./style.css";

// Students never download the admin code.
const Admin = lazy(() => import("./pages/admin/Admin"));
// The PDF code is large, so it loads with the first book opened.
const Reader = lazy(() => import("./pages/Reader"));

/** Browsers only scroll to #targets on a full page load, so do it for in-app links too. */
function ScrollToTarget() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}

function Header() {
  const { user } = useStore().session;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="site band">
        <Link className="logo" to="/"><img src="/images/logo.svg" alt="" width="52" height="36" />Code Book</Link>
        <nav aria-label="Main">
          <NavLink to="/bsc-csit">BSc CSIT</NavLink>
          <NavLink to="/bitm">BITM</NavLink>
          <NavLink to="/bim">BIM</NavLink>
          <Link to="/#contact">Contact</Link>
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          {user ? <><NavLink to="/saved">Saved</NavLink><NavLink to="/account">Account</NavLink></> : <NavLink to="/login">Log in</NavLink>}
        </nav>
      </header>
    </>
  );
}

function NotFound() {
  useTitle("Page not found | CodeBook");
  return <main id="main" className="state band"><h1>Page not found</h1><Link className="button" to="/">Go to the home page</Link></main>;
}

const waiting = <main className="state band" role="status">Loading…</main>;

function App() {
  // An open book fills the window.
  if (useLocation().pathname.startsWith("/read/")) {
    return <Suspense fallback={waiting}><Routes><Route path="/read/:kind/:id" element={<Reader />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></Suspense>;
  }
  return (
    <>
      <ScrollToTarget />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/bsc-csit" element={<ProgramPage key="csit" program="csit" />} />
        <Route path="/bitm" element={<ProgramPage key="bitm" program="bitm" />} />
        <Route path="/bim" element={<ProgramPage key="bim" program="bim" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin/*" element={<Suspense fallback={waiting}><Admin /></Suspense>} />
        {/* Addresses from the old site */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/bsccsit.html" element={<Navigate to="/bsc-csit" replace />} />
        <Route path="/bim.html" element={<Navigate to="/bim" replace />} />
        <Route path="/logsignup.html" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer className="band">
        <p>© 2023 CodeBook</p>
        <p><Link to="/bsc-csit">BSc CSIT</Link> <Link to="/bitm">BITM</Link> <Link to="/bim">BIM</Link> <a href="mailto:codebook23@gmail.com">codebook23@gmail.com</a></p>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider><App /></StoreProvider>
    </BrowserRouter>
  </StrictMode>,
);
