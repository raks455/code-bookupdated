/* Shared behaviour for every page. Content lives in data.js. */
{
  const $ = (id) => document.getElementById(id);
  const ORDINALS = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();

  // One flat list of subjects drives the catalogue pages and the home search.
  const subjects = Object.entries(PROGRAMS).flatMap(([program, { name, page, semesters }]) =>
    semesters.flatMap((list, i) =>
      list.map(([subject, key, elective]) => {
        const book = key ? BOOKS[key] : null;
        return {
          program, name, page, subject, book, elective: !!elective, semester: i + 1,
          id: `s${i + 1}-${slug(subject)}`,
          text: norm(`${subject} ${book ? `${book.title} ${book.author}` : ""}`),
        };
      })));

  const matches = (item, query) => norm(query).split(" ").every((word) => item.text.includes(word));

  function bookLink(book) {
    if (book.free) return { label: "Read free", url: book.free, free: true };
    if (book.preview) return book.preview;
    if (SITE.megaLinksWork && book.mega) return { label: "Open book", url: `https://mega.nz/file/${book.mega}` };
    if (book.noSearch) return null;
    const words = book.search || `${book.title.split(":")[0]} ${book.author.split(/,| & /)[0]}`;
    return { label: "Find a copy", url: `https://openlibrary.org/search?q=${encodeURIComponent(words)}` };
  }

  /* ---------- Program pages ---------- */
  const program = document.body.dataset.program;
  if (program) {
    const mine = subjects.filter((s) => s.program === program);
    const search = $("search");
    const filter = $("filter");

    const card = (s) => {
      const link = bookLink(s.book);
      return `<li class="card" id="${s.id}">
        <div class="cover"><img src="images/${esc(s.book.cover)}" alt="" loading="lazy"></div>
        <h3>${esc(s.subject)}</h3>
        ${s.elective ? '<span class="tag">Elective</span>' : ""}
        <p>${esc(s.book.title)}<br><span>${esc(s.book.author)}</span></p>
        ${link
          ? `<a class="button${link.free ? " free" : ""}" href="${esc(link.url)}" target="_blank" rel="noopener" aria-label="${esc(`${link.label}: ${s.book.title}`)}">${esc(link.label)}</a>`
          : '<span class="unavailable">Not available online</span>'}
      </li>`;
    };

    const render = () => {
      const shown = mine.filter((s) =>
        matches(s, search.value) &&
        (filter.value === "all" ||
          (filter.value === "free" && s.book && s.book.free) ||
          (filter.value === "core" && !s.elective) ||
          (filter.value === "elective" && s.elective)));

      $("catalogue").innerHTML = ORDINALS.map((ordinal, i) => {
        const list = shown.filter((s) => s.semester === i + 1);
        if (!list.length) return "";
        const books = list.filter((s) => s.book);
        const rest = list.filter((s) => !s.book);
        return `<section class="semester" id="semester-${i + 1}">
          <h2>${ordinal} semester</h2>
          ${books.length ? `<ul class="cards">${books.map(card).join("")}</ul>` : ""}
          ${rest.length ? `<div class="pending"><h3>No book listed yet</h3><ul>${rest.map((s) =>
            `<li id="${s.id}">${esc(s.subject)}${s.elective ? " <span>(elective)</span>" : ""}</li>`).join("")}</ul></div>` : ""}
        </section>`;
      }).join("") || '<p class="empty">No subject or book matches that. Try a shorter word, or set the filter back to all subjects.</p>';

      for (const a of document.querySelectorAll("#semesters a")) {
        a.toggleAttribute("aria-disabled", !document.querySelector(a.getAttribute("href")));
      }
      const active = search.value.trim() || filter.value !== "all";
      $("status").textContent = active ? `${shown.length} of ${mine.length} subjects` : `${mine.length} subjects`;
    };

    $("semesters").innerHTML = ORDINALS.map((o, i) => `<a href="#semester-${i + 1}" aria-label="${o} semester">Sem ${i + 1}</a>`).join("");
    search.value = new URLSearchParams(location.search).get("q") || "";
    search.addEventListener("input", render);
    filter.addEventListener("change", render);
    $("tools").addEventListener("submit", (e) => e.preventDefault());
    render();
    // Cards are built here, after the browser has already tried to find the #target.
    if (location.hash) location.replace(location.hash);
  }

  /* ---------- Home page ---------- */
  if ($("home-search")) {
    const input = $("search");
    const results = $("results");
    const LIMIT = 6;
    const update = () => {
      const query = input.value.trim();
      const found = query ? subjects.filter((s) => matches(s, query)) : [];
      results.hidden = !query;
      results.innerHTML = found.slice(0, LIMIT).map((s) =>
        `<li><a href="${s.page}#${s.id}"><strong>${esc(s.subject)}</strong><span>${esc(s.name)}, semester ${s.semester}${s.book ? "" : ", no book listed yet"}</span></a></li>`).join("");
      $("status").textContent = !query ? "" : !found.length ? "Nothing matches that. Try a subject, title or author."
        : found.length > LIMIT ? `Showing ${LIMIT} of ${found.length} matches. Keep typing to narrow it down.`
        : `${found.length} ${found.length === 1 ? "match" : "matches"}`;
    };
    input.addEventListener("input", update);
    $("home-search").addEventListener("submit", (e) => {
      e.preventDefault();
      const first = results.querySelector("a");
      if (first) location.href = first.href;
    });
    update();

    for (const nav of document.querySelectorAll("[data-semesters]")) {
      const { page } = PROGRAMS[nav.dataset.semesters];
      nav.innerHTML = ORDINALS.map((o, i) => `<a href="${page}#semester-${i + 1}" aria-label="${o} semester">${i + 1}</a>`).join("");
    }

    // There is no server, so the form hands the message to the visitor's email app.
    $("contact-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = `CodeBook message from ${$("name").value.trim()}`;
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent($("message").value)}`;
      $("sent").textContent = `Your email app should open with the message ready to send. If it doesn't, write to ${SITE.email}.`;
    });
  }

  /* ---------- Login and sign up ---------- */
  if ($("login-form")) {
    const show = () => {
      const signup = location.hash === "#signup";
      $("signup-form").hidden = !signup;
      $("login-form").hidden = signup;
      $("notice").textContent = "";
    };
    addEventListener("hashchange", show);
    show();
    for (const id of ["login-form", "signup-form"]) {
      // Accounts need a server. Until one exists, say so and send nothing.
      $(id).addEventListener("submit", (e) => {
        e.preventDefault();
        $("notice").textContent = "Accounts aren't open yet, so nothing was sent or saved. You can browse every book without one.";
      });
    }
  }
}
