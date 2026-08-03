# Dr. G.V. Gopi — Personal & Professional Website

A complete, self-hosted website for **Dr. G.V. Gopi, Scientist-F, Wildlife
Institute of India (WII)**, with a private admin dashboard that lets him
manage every part of the site himself — no developer needed after setup.

The public site covers **Home, About, Achievements, Awards, Research
Papers, Contributions (events/photos/videos), and Contact**. The admin
dashboard at `/admin` lets Dr. Gopi log in and add, edit, or delete
anything on the site, including uploading large photos and videos
straight from his computer or an external/internal drive.

---

## 1. How it's built (plain-language overview)

- **Backend:** Node.js + Express — a small server that stores all the
  content and serves the website.
- **Database:** SQLite — a single file on disk (`data/gopi_site.db`).
  No separate database server to install or manage.
- **File storage:** Uploaded photos, videos, and PDFs are saved directly
  to the `uploads/` folder on the server's disk (not in the database),
  which is the right way to handle large files.
- **Frontend:** Plain HTML, CSS, and JavaScript — no build step, no
  framework to install. Open it and it works.
- **Authentication:** A single admin account (Dr. Gopi's) protected by a
  password and secure login sessions (JWT). Only someone logged in can
  add/edit/delete content; anyone can view the public site.

---

## 2. Project structure

```
gopi-wildlife-website/
├── server.js                 # Main server — start here
├── package.json               # Dependencies & npm scripts
├── .env.example                # Copy to .env and fill in your settings
├── .gitignore
│
├── config/
│   └── db.js                  # Database connection + table creation
│
├── middleware/
│   ├── auth.js                 # Protects admin-only routes
│   └── upload.js                # Handles large file uploads (Multer)
│
├── routes/
│   ├── auth.js                  # Login, session check, change password
│   ├── profile.js                # Home/About content + profile photo
│   ├── publications.js            # Research papers (CRUD) + PDF upload
│   ├── awards.js                   # Awards (CRUD) + photo upload
│   ├── achievements.js              # Achievements (CRUD) + photo upload
│   ├── events.js                     # Conferences/seminars/teaching/etc.
│   │                                    (CRUD) + photo/video uploads
│   └── contact.js                     # Public contact form + admin inbox
│
├── scripts/
│   ├── createAdmin.js          # Run once to create Dr. Gopi's login
│   └── seedContent.js           # Optional: pre-fills real WII profile
│                                  data & publication list
│
├── data/                        # SQLite database file lives here
├── uploads/                      # Uploaded photos/videos/PDFs live here
│   ├── photos/
│   ├── videos/
│   ├── documents/
│   └── profile/
│
└── public/                        # Everything the browser loads
    ├── index.html                  # The public website (all sections)
    ├── admin.html                   # The admin dashboard
    ├── css/
    │   ├── style.css                 # Public site styling
    │   └── admin.css                  # Admin dashboard styling
    ├── js/
    │   ├── main.js                     # Public site behaviour
    │   └── admin.js                      # Admin dashboard behaviour
    └── assets/                            # Placeholder images
```

---

## 3. Step-by-step setup

### Requirements
- [Node.js](https://nodejs.org) version 18 or newer installed on the
  computer or server that will run the website.

### Step 1 — Install dependencies
Open a terminal in the project folder and run:
```bash
npm install
```

### Step 2 — Configure your settings
Copy the example environment file and edit it:
```bash
cp .env.example .env
```
Open `.env` in any text editor and set:
- `JWT_SECRET` — a long random string (the file tells you a command to
  generate one).
- `ADMIN_USERNAME` and `ADMIN_PASSWORD` — the login Dr. Gopi will use to
  access `/admin`. Choose a strong password.
- `MAX_UPLOAD_MB` — the largest single file allowed (defaults to 1024 MB
  = 1 GB, enough for long lecture videos; raise it if needed).
- `REPLY_FROM_EMAIL` — the address used as the signature when Dr. Gopi
  clicks "Reply" on a message in the admin Messages panel. Set once
  here; it is not editable anywhere else in the app.

### Step 3 — Create the admin account
```bash
npm run create-admin
```
This reads the `ADMIN_*` values from `.env` and creates Dr. Gopi's login.
Re-running this command safely updates the password if it changes.

### Step 4 — (Optional but recommended) Pre-fill real content
```bash
npm run seed-content
```
This adds Dr. Gopi's real, publicly-published profile (bio, full
career history, education, memberships), 37 real peer-reviewed
publications, 12 real awards/grants/honours, a set of real committee
roles and career achievements, and 7 real conferences/trainings —
all sourced from his official WII CV — so the site starts with
substantial, genuine content instead of being empty. Everything it
adds can be edited, reordered, or deleted afterwards from the
dashboard. No stock photos are added — Dr. Gopi uploads his own from
the admin panel. This script only fills tables that are still empty;
it won't overwrite anything you've already added.

**If Publications ever look out of order** (e.g. after using the ↑ ↓
reorder buttons), run:
```bash
npm run reset-pub-order
```
This resets manual ordering so publications go back to strict
newest-to-oldest by year.

### Step 5 — Start the website
```bash
npm start
```
You should see:
```
Public site:   http://localhost:4000
Admin login:   http://localhost:4000/admin
```
Open that address in a browser. For everyday development, `npm run dev`
restarts the server automatically when you edit a file.

### Step 6 — Log in and start adding content
Go to `http://localhost:4000/admin`, log in with the username/password
from `.env`, and use the left-hand menu to:
- **Home & About** — edit the bio, designation, contact details, research
  interests, education, positions, memberships, and upload a profile
  photo.
- **Research Papers** — add each publication with authors, journal,
  year, and a link to the paper (DOI/URL); optionally attach a PDF.
- **Awards** / **Achievements** — add entries with an optional photo.
- **Events & Contributions** — add conferences, seminars, teaching
  sessions, workshops, or fieldwork trips; mark each as **upcoming**,
  **ongoing**, or **past**; then click **Manage media** to upload any
  number of photos and videos to that event (drag-and-drop supported,
  large files supported).
- **Messages** — read messages sent through the public Contact form.
- **Settings** — change the admin password at any time.

Every change appears on the public site immediately — there is no
separate "publish" step.

---

## 4. Putting the site online (making it public)

Running `npm start` on your own computer only serves the site on that
computer. To make it reachable from the internet, deploy it to any
Node.js-capable host (for example a small cloud VM, Render, Railway, or
a shared hosting plan that supports Node.js):

1. Copy the whole project folder to the server.
2. Run `npm install`, set up `.env` there, and run `npm run create-admin`.
3. Use a process manager such as [PM2](https://pm2.keymetrics.io/) to
   keep the server running: `npx pm2 start server.js --name gopi-site`.
4. Put the site behind a domain name and HTTPS using a reverse proxy
   such as Nginx or Caddy, or your hosting provider's built-in HTTPS.
5. Make sure the `data/` and `uploads/` folders are included in your
   backup routine — they hold the database and every uploaded file.

---

## 5. Notes on large uploads

- Photos, videos, and PDFs are streamed directly to disk as they upload
  (they are never held fully in server memory), so multi-hundred-MB
  video files are handled safely.
- The per-file size ceiling is controlled by `MAX_UPLOAD_MB` in `.env`.
  Raise it for very long lecture recordings or high-resolution drone
  footage; lower it if disk space is a concern.
- Up to 20 files can be uploaded to a single event at once from the
  media manager.
- Supported types: JPG, PNG, WEBP, GIF images; MP4, WEBM, MOV, MKV
  videos; PDF documents.

## 6. Security notes

- Only the single admin account can create, edit, or delete content;
  the rest of the site (including the Contact form) is read-only/public
  by design.
- Passwords are hashed with bcrypt and never stored in plain text.
- Login attempts and contact-form submissions are rate-limited to
  reduce abuse.
- Change the default admin password immediately after first login via
  **Settings → Change password**, and avoid leaving the real password
  sitting in `.env` on a shared machine.

---

## 7. Customizing the design

All colors, fonts, and layout rules live in `public/css/style.css`
(public site) and `public/css/admin.css` (dashboard), defined as CSS
variables near the top of each file — change a value once and it
updates everywhere. The recurring contour-line graphic used as a
section divider is plain inline SVG in `public/index.html` and can be
restyled or removed the same way.
