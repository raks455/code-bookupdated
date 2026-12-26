import type { Message } from "../../../../shared/types";
import { api } from "../../api";
import { ErrorText, useAction } from "../../ui";
import { ConfirmButton, useList } from "./shared";

export function Messages({ onChange }: { onChange(): Promise<unknown> }) {
  const { items, error, refresh } = useList<Message>("/admin/messages");
  const mark = useAction();
  const update = () => Promise.all([refresh(), onChange()]);
  return (
    <>
      <h1>Messages</h1>
      {(error || mark.error) && <ErrorText>{error || mark.error}</ErrorText>}
      <p role="status">{!items ? !error && "Loading messages…" : !items.length ? "No messages yet. They arrive here from the contact form." : `${items.filter((m) => !m.read).length} unread`}</p>
      <ul className="rows">
        {items?.map((m) => (
          <li key={m.id} className={m.read ? "message" : "message unread"}>
            <div>
              <h3>{m.name}{!m.read && <span className="tag"> New</span>}</h3>
              <span>{m.email}, <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time></span>
              <p>{m.message}</p>
            </div>
            <div className="actions">
              <a className="button" href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to CodeBook")}`} aria-label={`Reply to ${m.name}`}>Reply</a>
              <button className="button quiet" disabled={mark.busy} onClick={() => mark.run(async () => { await api("PUT", `/admin/messages/${m.id}`, { read: !m.read }); await update(); })}>Mark as {m.read ? "unread" : "read"}</button>
              <ConfirmButton label="Delete" name={`message from ${m.name}`} title="Delete this message?" confirm="Delete message" action={async () => { await api("DELETE", `/admin/messages/${m.id}`); await update(); }}>
                The message from {m.name} can’t be recovered.
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
