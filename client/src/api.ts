/** Calls the API and returns its JSON, or throws an Error whose message can be shown to people. */
export async function api<T>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const file = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": file ? "application/pdf" : "application/json" },
      body: body === undefined ? undefined : file ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn’t reach CodeBook. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new Error(data?.error ?? "CodeBook isn’t responding right now. Please try again in a minute.");
  return data as T;
}
