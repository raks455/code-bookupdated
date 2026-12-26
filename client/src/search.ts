import type { Book, Subject } from "../../shared/types";

const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}+]+/gu, " ").trim();

/** True when every word of the query appears in the subject, course code, title or author. */
export function matches(query: string, subject: Subject, book: Book | undefined): boolean {
  const text = words(`${subject.name} ${subject.code ?? ""} ${book ? `${book.title} ${book.author}` : ""}`);
  return words(query).split(" ").every((word) => text.includes(word));
}

export const ORDINALS = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"];
