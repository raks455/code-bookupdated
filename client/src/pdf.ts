import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { api } from "./api";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Fonts and image decoders, copied out of pdfjs-dist by vite.config.ts. */
const ASSETS = `${location.origin}/pdfjs/`;
const CHUNK = 256 * 1024;

export interface Chapter {
  title: string;
  dest: unknown;
}
export interface Pdf {
  document: pdfjs.PDFDocumentProxy;
  count: number;
  /** Page width divided by height. */
  ratio: number;
  chapters: Chapter[];
  pageOf(chapter: Chapter): Promise<number>;
}

/** Loads a large file from another site piece by piece. pdf.js can't do this itself, because
    browsers hide the headers it needs on files from other sites. Our API looks up the size.
    `index` is a page index made by tools/page_index.py; it stands at the end of the file. */
class RemoteFile extends pdfjs.PDFDataRangeTransport {
  constructor(private readonly url: string, private readonly bytes: number, private readonly index: Uint8Array, private readonly onError: () => void) {
    super(bytes + index.length, null);
  }
  override requestDataRange(begin: number, end: number) {
    this.read(begin, Math.min(end, this.bytes)).then((remote) => {
      const local = this.index.slice(Math.max(begin - this.bytes, 0), Math.max(end - this.bytes, 0));
      const data = new Uint8Array(remote.length + local.length);
      data.set(remote);
      data.set(local, remote.length);
      this.onDataRange(begin, data);
    }, this.onError);
  }
  private async read(begin: number, end: number, retry = true): Promise<Uint8Array> {
    if (begin >= end) return new Uint8Array();
    try {
      const res = await fetch(this.url, { headers: { Range: `bytes=${begin}-${end - 1}` } });
      if (res.status !== 206) throw new Error(`Unexpected answer ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    } catch (error) {
      if (!retry) throw error;
      return this.read(begin, end, false);
    }
  }
}

/** The page index for a file, or nothing if there is none or it was made for another version. */
async function pageIndex(url: string, bytes: number): Promise<Uint8Array> {
  const res = await fetch(`/library/index/${url.split("/").at(-1)}.bin`).catch(() => null);
  const data = res?.ok ? new Uint8Array(await res.arrayBuffer()) : new Uint8Array();
  // It ends with the position of its own table, counted from the start of the original file.
  const start = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(new TextDecoder("latin1").decode(data.slice(-64)))?.[1]) - bytes;
  const table = new TextDecoder("latin1").decode(data.slice(start, start + 20));
  return start > 0 && /^\d+ 0 obj/.test(table) ? data : new Uint8Array();
}

export function openPdf(url: string) {
  let close = () => {};
  let closed = false;
  const load = async (): Promise<Pdf> => {
    const options: Parameters<typeof pdfjs.getDocument>[0] = {
      // Fetch only the pages being read. Some books are over 100 MB.
      disableAutoFetch: true, disableStream: true, rangeChunkSize: CHUNK,
      cMapUrl: `${ASSETS}cmaps/`, standardFontDataUrl: `${ASSETS}standard_fonts/`, wasmUrl: `${ASSETS}wasm/`, iccUrl: `${ASSETS}iccs/`,
    };
    let fail = (_: Error) => {};
    const broken = new Promise<never>((_, reject) => { fail = reject; });
    broken.catch(() => {});
    if (url.startsWith("https://")) {
      const { bytes } = await api<{ bytes: number }>("GET", `/file-size?${new URLSearchParams({ url })}`);
      options.range = new RemoteFile(url, bytes, await pageIndex(url, bytes), () => fail(new Error("The connection was lost")));
    } else options.url = url;
    if (closed) throw new Error("Closed");
    const task = pdfjs.getDocument(options);
    close = () => void task.destroy();
    const document = await Promise.race([task.promise, broken]);
    // The first page can be a cover of another shape.
    const sample = (await document.getPage(Math.min(2, document.numPages))).getViewport({ scale: 1 });
    const outline = (await document.getOutline().catch(() => null)) ?? [];
    return {
      document,
      count: document.numPages,
      ratio: sample.width / sample.height,
      chapters: outline.filter((o) => o.dest).map((o) => ({ title: o.title, dest: o.dest })),
      async pageOf({ dest }) {
        const place = typeof dest === "string" ? await document.getDestination(dest) : (dest as unknown[] | null);
        const target = place?.[0];
        if (typeof target === "number") return target + 1;
        return target ? (await document.getPageIndex(target as Parameters<typeof document.getPageIndex>[0])) + 1 : 1;
      },
    };
  };
  return {
    pdf: load(),
    close() {
      closed = true;
      close();
    },
  };
}

/** Keeps the last few drawn pages, so turning back and forth is instant. */
export class PageCache {
  private readonly pages = new Map<string, { canvas: HTMLCanvasElement; cancel(): void }>();
  constructor(private readonly pdf: Pdf, private readonly onError: () => void) {}

  /** Returns the canvas at once and draws the page into it. */
  get(number: number, width: number, height: number): HTMLCanvasElement {
    const key = `${number}@${width}`;
    let entry = this.pages.get(key);
    if (entry) this.pages.delete(key);
    else entry = this.draw(number, width, height);
    this.pages.set(key, entry); // Most recently used goes last.
    for (const [oldest, { cancel }] of this.pages) {
      if (this.pages.size <= 12) break;
      cancel();
      this.pages.delete(oldest);
    }
    return entry.canvas;
  }

  clear() {
    for (const { cancel } of this.pages.values()) cancel();
    this.pages.clear();
  }

  private draw(number: number, width: number, height: number) {
    const canvas = document.createElement("canvas");
    let cancelled = false;
    let task: pdfjs.RenderTask | undefined;
    const run = async () => {
      const page = await this.pdf.document.getPage(number);
      if (cancelled) return;
      const natural = page.getViewport({ scale: 1 });
      const fit = Math.min(width / natural.width, height / natural.height);
      // Phones run out of memory with very large canvases.
      const sharp = Math.min(devicePixelRatio, 2.5, Math.sqrt(12e6 / (natural.width * natural.height)) / fit);
      const viewport = page.getViewport({ scale: fit * sharp });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      canvas.style.width = `${natural.width * fit}px`;
      canvas.style.height = `${natural.height * fit}px`;
      task = page.render({ canvas, viewport });
      await task.promise;
      canvas.dataset.page = String(number);
    };
    run().catch(() => {
      if (!cancelled) this.onError();
    });
    return {
      canvas,
      cancel() {
        cancelled = true;
        task?.cancel();
        canvas.width = 0;
      },
    };
  }
}
