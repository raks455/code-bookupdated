# CodeBook

[![CI](https://github.com/raks455/code-bookupdated/actions/workflows/ci.yml/badge.svg)](https://github.com/raks455/code-bookupdated/actions/workflows/ci.yml)

A library for BSc CSIT, BITM and BIM students at Tribhuvan University. It lists the textbook and notes for each subject across all eight semesters, and opens the free ones in a reader where you click a page to turn it.

![CodeBook home page](docs/home.png)

## Features

- Search every subject, course code, title and author, or browse by semester with filters
- A page-turning reader for books and notes, by click, swipe or keyboard, that remembers your page
- Current syllabuses: BSc CSIT 2079 and BITM 2025, with BIM kept for older batches
- 72 openly licensed books and sets of lecture notes to read on the site, each with its author and licence
- Accounts with saved books, password change and account deletion
- Links to notes on Hamro CSIT, CSIT Tutor, Ankit Pangeni's site and Study Notes Nepal, all credited to their owners
- Admin area to manage subjects, notes and books, answer messages and reset passwords
- Works on phones, by keyboard and with screen readers

![A book open in the reader](docs/reader.png)

![BSc CSIT books by semester](docs/semesters.png)

## Built with

| Part | Tools |
| --- | --- |
| Frontend | React, React Router, Vite, PDF.js, plain CSS |
| API | Node.js, Express, Zod |
| Database | PostgreSQL |
| Tests and CI | Node test runner, GitHub Actions |

Everything is TypeScript. The browser and the server share one set of types, in `shared/types.ts`.

```
client/   React app            -> Vercel
server/   Express API          -> Render
shared/   types used by both
```

## How it works

The website and the API are hosted on different services. Vercel forwards `/api/*` to Render, so the browser only ever talks to one address. That lets the login cookie stay `HttpOnly` and `SameSite=Lax`, with no cross-site cookies.

- Passwords are hashed with scrypt. The database stores only a hash of each session token, so a leaked database can't be used to log in.
- Login attempts are limited per account and per address, and requests from other websites are refused.
- The reader loads only the pages being read. OpenStax books of up to 290 MB stay on openstax.org, and a small page index made by `tools/page_index.py` lets the reader jump straight to any page.
- PDFs an admin uploads are stored in PostgreSQL, because files on Render's free plan are lost at every restart.

## Run it on your computer

You need Node.js 22.9 or newer. No database setup is needed: development uses a PostgreSQL that runs inside Node.

```sh
npm install
cp .env.example .env   # set ADMIN_EMAIL and ADMIN_PASSWORD to get an admin account
npm run dev            # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs the API tests |
| `npm run build` | Checks types and builds both parts |
| `npm run set-password -- name@example.com` | Gives an account a new password (run `npm run build` first) |

## Put it online

1. **Database.** Create a free PostgreSQL database, for example on [Neon](https://neon.tech), and copy its connection string. Render's own free database is deleted after about a month.
2. **API.** In Render, choose **New > Blueprint** and pick this repository. Fill in:
   - `DATABASE_URL`: the connection string
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: your admin login, 12 characters or more
   - `CLIENT_ORIGIN`: your Vercel address, such as `https://codebook.vercel.app`. If you don't have it yet, enter a guess and correct it after step 4.
3. **Connect the two.** If Render gave the API an address other than `https://codebook-api.onrender.com`, change it in `vercel.json` and push.
4. **Website.** In Vercel, import this repository and deploy. The settings come from `vercel.json`.
5. **Check.** Open the website and log in as the admin. "This site may not call the API" means `CLIENT_ORIGIN` doesn't match the website's address.

Render's free plan sleeps after 15 quiet minutes, so the first visit after that can take up to a minute.

## Books and notes

`server/seed-library.ts` lists every book and set of notes that can be read on the site, with its author, licence and source. The files are in `client/public/library`. Many are licensed for non-commercial use only, so keep the site free of charge and free of adverts, and keep the credits visible.

Add only files whose authors allow copies. For anyone else's notes, add a link.
