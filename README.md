# Rosey Chan — Project Map

A phone-first project management calendar for Rosey: all projects on one calendar (each with its own colour), a "this week — am I free?" strip for scheduling on the spot, action items per project, and a searchable directory of the full network.

No backend, no logins — it's a static site that runs anywhere, built for GitHub Pages.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `styles.css` | All styling |
| `app.js` | Calendar, drawer, deadlines, people directory |
| `seed-data.js` | **Edit this** to change projects, colours, or pre-loaded items |
| `contacts-data.js` | The 269 contacts, generated from the Airtable CSV |

## Editing contacts

The People tab loads from `contacts-data.js` (the CSV export). You can **+ Add contact** and **edit** any contact (the ✎ button) right in the app — including pinning someone to the top as a priority. Like calendar items, these edits save to that device's browser layered over the CSV; they travel via Export/Import but don't rewrite the CSV file. To make a contact change permanent for everyone, edit `contacts-data.js` in the repo (or re-export the CSV and regenerate it).

## Notes

- **Background** is a still abstract gradient (pure CSS, no image file) — soft blue/violet/teal/orange glows on deep navy with fine grain.
- **Items** can span a date range (the task name appears on every covered day; multi-day items pin to the top of day detail), carry priority (urgent/medium/not urgent), notes, attachments and a complete tick.
- **Subtasks**: open any task and add steps under "Subtasks". Steps with a date appear on the calendar too, always labelled with their parent task. All steps across every project also get their own **To-do tab**, listed in date order with date blocks like the Deadlines tab. The Deadlines tab itself shows only top-level milestones.
- **Meetings** can be linked to a person from the People tab (the + Meeting button does this automatically) — the meeting's detail card then shows that person's stored info with an "Open in People" shortcut.
- **Attachments** are stored inside the browser, so keep them under ~2 MB each and use them sparingly — browser storage tops out around 5 MB total. For anything bigger, paste a Google Drive/Dropbox link in the item's notes instead.
- **Photos** in the People tab use the Airtable links from the CSV, which expire (the current ones already have). Faces show wherever a link still works; everyone else gets a colour initial. Re-exporting a fresh CSV from Airtable and regenerating `contacts-data.js` refreshes them for a while, but Airtable links always expire eventually — a permanent fix is downloading the photos into the repo.

## Put it live on GitHub Pages (5 minutes)

1. Create a new repository on github.com (e.g. `rosey-project-map`). Make it **Private** if you don't want the contact list public — Pages works on private repos with GitHub Pro, otherwise see the privacy note below.
2. Upload all five files (drag and drop on the repo page → "Add file" → "Upload files").
3. Go to **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/rosey-project-map/`.
5. On Rosey's phone, open that link in Safari/Chrome → Share → **Add to Home Screen**. It now opens like an app.

> **Privacy note:** a public GitHub Pages site means the URL — and the contacts inside `contacts-data.js` — is reachable by anyone who has the link (it won't be advertised, but it isn't protected). If that's a concern, options: keep the repo private with GitHub Pro Pages, host on Cloudflare Pages/Netlify with password protection (free), or strip emails/phones from `contacts-data.js`.

## How data is saved

- Events and tasks added in the browser are saved **on that device** (localStorage). Rosey's phone and your laptop each keep their own copy.
- To sync or back up: **Export** downloads a JSON file → send it over → **Import** on the other device.
- To make dates permanent for everyone, add them to `seed-data.js` in the repo — anything there loads for every fresh visitor.

## Updating the contact list

When the Airtable changes, re-export the CSV and regenerate `contacts-data.js` (ask Claude to do it again, or edit entries by hand — it's plain JSON).

## Changing projects or colours

Open `seed-data.js`. Each project has an `id`, `name`, and `hex` colour. Add or rename freely; events reference projects by `id`.
