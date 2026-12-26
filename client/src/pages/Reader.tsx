import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Link, useLocation, useParams } from "react-router";
import { PROGRAMS, readable, type Subject } from "../../../shared/types";
import { openPdf, PageCache, type Chapter, type Pdf } from "../pdf";
import { useStore } from "../store";
import { useTitle } from "../ui";

/** The view, and the page it is turning away from while the animation runs. */
interface View {
  page: number;
  from: number | null;
}
interface Size {
  width: number;
  height: number;
}

const ZOOMS = [1, 1.5, 2, 3];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  useEffect(() => {
    let timer = 0;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      clearTimeout(timer);
      // Pages are drawn again at every new size, so wait until resizing stops.
      timer = window.setTimeout(() => setSize({ width, height }), 120);
    });
    observer.observe(ref.current!);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);
  return { ref, size };
}

function Sheet({ canvas, side }: { canvas?: HTMLCanvasElement; side: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current!.replaceChildren(...(canvas ? [canvas] : []));
  }, [canvas]);
  return <div className={`sheet ${side}`} ref={ref} />;
}

function Pages({ pdf, storageKey, original }: { pdf: Pdf; storageKey: string; original: string }) {
  const { count, ratio } = pdf;
  const { ref, size } = useSize();
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const cache = useMemo(() => new PageCache(pdf, () => setFailed(true)), [pdf]);
  useEffect(() => () => cache.clear(), [cache]);
  const [view, setView] = useState<View>(() => ({ page: Math.min(Math.max(Number(localStorage.getItem(storageKey)) || 1, 1), count), from: null }));

  // Two facing pages like an open book; one page on phones and for wide slides.
  const double = !!size && size.width >= 860 && ratio < 1;
  const step = double ? 2 : 1;
  // Facing pages start on an even number. The cover stands alone on the right.
  const start = useCallback((page: number) => (double ? page - (page % 2) : page), [double]);
  const now = start(view.page);
  const last = start(count);

  const go = useCallback((page: number) => setView((v) => {
    const target = Math.min(Math.max(page, 1), count);
    return start(target) === start(v.page) ? v : { page: target, from: calm.matches ? null : v.page };
  }), [count, start]);
  const next = useCallback(() => setView((v) => {
    const target = start(v.page) + step;
    return target > count ? v : { page: target, from: calm.matches ? null : v.page };
  }), [count, start, step]);
  const previous = useCallback(() => setView((v) => {
    const target = start(v.page) - step;
    return target < (double ? 0 : 1) ? v : { page: Math.max(target, 1), from: calm.matches ? null : v.page };
  }), [double, start, step]);

  useEffect(() => localStorage.setItem(storageKey, String(view.page)), [storageKey, view.page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") next();
      else if (e.key === "ArrowLeft" || e.key === "PageUp") previous();
      else if (e.key === "Home") go(1);
      else if (e.key === "End") go(count);
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [next, previous, go, count]);

  const pressed = useRef<number | null>(null);
  const release = (e: PointerEvent<HTMLDivElement>) => {
    const moved = pressed.current === null ? NaN : e.clientX - pressed.current;
    pressed.current = null;
    if (Math.abs(moved) < 10) {
      const box = e.currentTarget.getBoundingClientRect();
      // One page has no left half to click, so its left edge goes back.
      if (e.clientX > box.left + box.width * (double ? 0.5 : 0.3)) next();
      else previous();
    } else if (zoom === 1 && Math.abs(moved) > 40) (moved < 0 ? next : previous)();
  };

  let paper: Size | null = null;
  if (size) {
    const width = Math.floor(Math.min(size.width / step, size.height * ratio) * zoom);
    paper = { width, height: Math.floor(width / ratio) };
  }
  const page = (n: number) => (paper && n >= 1 && n <= count ? cache.get(n, paper.width, paper.height) : undefined);

  // Draw the pages on either side early, so a turn shows them at once.
  useEffect(() => {
    if (!paper || view.from !== null) return;
    for (const n of double ? [now + 2, now + 3, now - 1, now - 2] : [now + 1, now - 1]) page(n);
  });

  const old = view.from === null ? now : start(view.from);
  const forward = now > old;
  const turning = old !== now;
  const low = Math.min(old, now);
  const high = Math.max(old, now);
  const shown = double ? [now, now + 1].filter((n) => n >= 1 && n <= count) : [now];
  const label = `${shown.length > 1 ? `Pages ${shown[0]} and ${shown[1]}` : `Page ${shown[0]}`} of ${count}`;
  const zoomBy = (by: number) => setZoom((z) => ZOOMS[ZOOMS.indexOf(z) + by] ?? z);

  return (
    <>
      <div className={zoom > 1 ? "stage zoomed" : "stage"} ref={ref}>
        {failed && <p className="reader-error" role="alert">A page could not be loaded. Check your connection, or <a href={original}>open the PDF</a>.</p>}
        {paper && (
          <div
            className={`book-open ${double ? "double" : "single"}${double && now === 0 ? " cover-only" : ""}${double && now === count ? " back-only" : ""}`}
            style={{ width: paper.width * step, height: paper.height }}
            role="img" aria-label={label}
            onPointerDown={(e) => { pressed.current = e.button === 0 ? e.clientX : null; }}
            onPointerUp={release} onPointerCancel={() => { pressed.current = null; }}
          >
            {double ? (
              <>
                {low >= 1 && <Sheet side="left" canvas={page(low)} />}
                {high + 1 <= count && <Sheet side="right" canvas={page(high + 1)} />}
              </>
            ) : <Sheet side="only" canvas={page(high)} />}
            {turning && (
              <div key={`${old}-${now}`} className={`leaf ${forward ? "forward" : "backward"}`} style={{ width: paper.width }} onAnimationEnd={() => setView((v) => ({ ...v, from: null }))}>
                <Sheet side="front" canvas={page(double ? low + 1 : low)} />
                <Sheet side="back" canvas={double ? page(high) : undefined} />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="reader-bar">
        <button onClick={previous} disabled={now <= (double ? 0 : 1)} aria-label="Previous page"><Icon d="M15 5l-7 7 7 7" /></button>
        <form onSubmit={(e) => { e.preventDefault(); go(Number(new FormData(e.currentTarget).get("page")) || view.page); }}>
          <label htmlFor="page">Page</label>
          <input id="page" key={view.page} name="page" type="number" inputMode="numeric" min={1} max={count} defaultValue={shown[0]} onBlur={(e) => go(Number(e.target.value) || view.page)} />
          <span>of {count}</span>
        </form>
        <button onClick={next} disabled={now >= last || now + step > count} aria-label="Next page"><Icon d="M9 5l7 7-7 7" /></button>
        <span className="gap" />
        <button onClick={() => zoomBy(-1)} disabled={zoom === ZOOMS[0]} aria-label="Zoom out"><Icon d="M5 12h14" /></button>
        <button onClick={() => zoomBy(1)} disabled={zoom === ZOOMS.at(-1)} aria-label="Zoom in"><Icon d="M5 12h14M12 5v14" /></button>
        {document.fullscreenEnabled && (
          <button aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}><Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></button>
        )}
        {pdf.chapters.length > 1 && <Contents chapters={pdf.chapters} onPick={(chapter) => void pdf.pageOf(chapter).then(go)} />}
        <p className="hidden-text" role="status">{label}</p>
      </div>
    </>
  );
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

function Contents({ chapters, onPick }: { chapters: Chapter[]; onPick(chapter: Chapter): void }) {
  return (
    <select aria-label="Go to a chapter" value="" onChange={(e) => onPick(chapters[Number(e.target.value)]!)}>
      <option value="" disabled>Contents</option>
      {chapters.map((c, i) => <option key={i} value={i}>{c.title}</option>)}
    </select>
  );
}

interface Work {
  title: string;
  author: string | null;
  url: string;
  licence: string | null;
  sourceUrl: string | null;
}

/** Finds the book or note in the address, and the subject to go back to. */
function useWork(): { work: Work | null; subject: Subject | undefined } {
  const { kind, id } = useParams();
  const { books, subjects } = useStore();
  if (kind === "book") {
    const book = books.get(id ?? "");
    return { work: book?.link ? { ...book, url: book.link.url } : null, subject: subjects.find((s) => s.bookId === id) };
  }
  const subject = kind === "note" ? subjects.find((s) => s.notes.some((n) => String(n.id) === id)) : undefined;
  return { work: subject?.notes.find((n) => String(n.id) === id) ?? null, subject };
}

export default function Reader() {
  const { work, subject } = useWork();
  const { state } = useLocation();
  const back = (state as { from?: string } | null)?.from ?? (subject ? `${PROGRAMS[subject.program].path}#${subject.id}` : "/");
  const url = work && readable(work.url) ? work.url : null;
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [failed, setFailed] = useState(false);
  useTitle(`${work?.title ?? "Not found"} | CodeBook`);

  useEffect(() => {
    if (!url) return;
    setPdf(null);
    setFailed(false);
    const opening = openPdf(url);
    let current = true;
    opening.pdf.then((p) => current && setPdf(p), () => current && setFailed(true));
    return () => {
      current = false;
      opening.close();
    };
  }, [url]);

  return (
    <main id="main" className="reader">
      <header>
        <Link to={back} aria-label="Close and go back"><Icon d="M6 6l12 12M18 6L6 18" /></Link>
        <div>
          <h1>{work?.title ?? "Not found"}</h1>
          {work && (
            <p>
              {work.author}
              {work.licence && <> · {work.licence}</>}
              {work.sourceUrl && <> · <a href={work.sourceUrl} target="_blank" rel="noopener">Original</a></>}
              {url && <> · <a href={url} target="_blank" rel="noopener">PDF</a></>}
            </p>
          )}
        </div>
      </header>
      {pdf && url ? <Pages key={url} pdf={pdf} storageKey={`page:${url}`} original={url} />
        : !url ? <p className="reader-note">This can’t be read here. It may have been removed.</p>
        : failed ? <p className="reader-note" role="alert">This file could not be opened. Check your connection, or <a href={url}>open the PDF</a> directly.</p>
        : <p className="reader-note" role="status">Opening…</p>}
    </main>
  );
}
