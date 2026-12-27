# Bahá’í Community of Wollongong — Static Website Mock-up & Admin Studio

A pared-down, modern static website mock-up created for the **Bahá’í Community of Wollongong** (Illawarra region), aligned with the dignified visual identity of the national Australian Bahá’í Community ([bahai.org.au](https://bahai.org.au)) and linked to the official worldwide Bahá’í website ([bahai.org](https://www.bahai.org)).

## Pages Included
- **Home (`index.html`)** — Single-page landing page with **Home**, **About**, **Local Activities** (with links to each activity’s events and all events), **Get Involved**, and **Contact**.
- **Events (`events.html`)** — Dedicated sub-site showing specific upcoming gatherings (devotionals, children's classes, youth groups, study circles) with filters by activity and frequency (**Weekly**, **Bi-weekly**, **Every 19 Days**, **One-off**).
- **Portable All-in-One (`wollongong-bahai-all-in-one.html`)** — Single-file version containing both pages, embedded stock photographs, and the complete Admin Studio CMS.
- **Launcher (`open-website.bat`)** — Double-click to open `index.html` in your default browser.

## Images (`images/`)
The six photo slots ship with stock-style local editorial photographs stored under `images/` (`hero-wollongong.jpg`, `about-community.jpg`, `act-devotional.jpg`, `act-children.jpg`, `act-youth.jpg`, `act-study.jpg`). Replace any slot via Admin Studio (`Edit Photo`) once consented local Wollongong photography is ready.

## Admin Login
Access Admin Studio via:
1. Click **Admin Login** in the footer
2. Press **`Ctrl+Shift+A`** (or `Cmd+Shift+A` on macOS)
3. Add **`#admin`** to the end of the URL

Default credentials: `fazel` / `wollongong`.

### Admin Studio Tabs & Key Features
- **Live Edit ON by default:** Click any heading, paragraph, button label, quote, caption, form label, or event detail to edit it directly on the page.
- **Page:** Reorder, hide/show, or add Home page sections, principles, activities, and hero quotes.
- **Events:** Add, edit, or remove gatherings with Date, Time, Location, Host, Notes, and Frequency (**One-off**, **Weekly**, **Bi-weekly**, or **Every 19 Days**).
- **Design:** Customize **Primary**, **Primary Accent**, **Secondary Accent**, and **Background** colours, typography pairing, and corner radius. Click the top-left emblem directly to replace or restore it.
- **Inbox:** View and export Get Involved and Contact form submissions as CSV.
- **Backup:** Download an updated single-file website (`.html`), export/import JSON backups, export a clean read-only snapshot, or reset to defaults.
- **Saving & Publishing:** In this static mock-up, edits save live to your browser (`localStorage`). Use **Backup -> Download Updated Single-File Website (.html)** or **JSON Backup** to share/publish changes.
