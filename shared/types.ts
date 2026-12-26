/* The contract between the API and the React app. */
export type Program = "csit" | "bitm" | "bim";

export const PROGRAMS: Record<Program, { name: string; path: string }> = {
  csit: { name: "BSc CSIT", path: "/bsc-csit" },
  bitm: { name: "BITM", path: "/bitm" },
  bim: { name: "BIM", path: "/bim" },
};

export const MAX_NOTE_BYTES = 4 * 1024 * 1024;

/** Other sites whose PDFs may be shown in the page reader. The server's security policy allows them. */
export const READER_HOSTS = ["https://assets.openstax.org", "https://ocw.mit.edu"];

/** True when a link is a PDF that the page reader can open. */
export const readable = (url: string) =>
  /^\/library\/[\w-]+\.pdf$|^\/api\/notes\/\d+\/file$/.test(url) || (/\.pdf$/i.test(url) && READER_HOSTS.some((host) => url.startsWith(`${host}/`)));

/** Who allows an openly licensed work to be shared, and where the original is. */
interface Licensed {
  licence: string | null;
  sourceUrl: string | null;
}

export interface BookLink {
  label: string;
  url: string;
  free: boolean;
}

export interface Book extends Licensed {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  link: BookLink | null;
}

export interface Note extends Licensed {
  id: number;
  title: string;
  author: string | null;
  url: string;
}

export interface Subject {
  id: string;
  program: Program;
  semester: number;
  name: string;
  code: string | null;
  elective: boolean;
  bookId: string | null;
  notes: Note[];
}

export interface Catalogue {
  books: Book[];
  subjects: Subject[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
}

export interface Session {
  user: User | null;
  saved: string[];
}

/** What an admin edits. `freeUrl` wins over the automatic library search link. */
export interface BookInput {
  title: string;
  author: string;
  cover: string | null;
  freeUrl: string | null;
}

export interface AdminBook extends BookInput {
  id: string;
}

export interface Message {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Overview {
  students: number;
  unread: number;
}

export interface Member extends User {
  joined: string;
  saved: number;
}

export interface SubjectInput {
  program: Program;
  semester: number;
  name: string;
  code: string | null;
  elective: boolean;
}
