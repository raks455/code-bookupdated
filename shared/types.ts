/* The contract between the API and the React app. */
export type Program = "csit" | "bim";

export const PROGRAMS: Record<Program, { name: string; path: string }> = {
  csit: { name: "BSc CSIT", path: "/bsc-csit" },
  bim: { name: "BIM", path: "/bim" },
};

export const MAX_NOTE_BYTES = 4 * 1024 * 1024;

export interface BookLink {
  label: string;
  url: string;
  free: boolean;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  link: BookLink | null;
}

export interface Note {
  id: number;
  title: string;
  url: string;
}

export interface Subject {
  id: string;
  program: Program;
  semester: number;
  name: string;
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
}
