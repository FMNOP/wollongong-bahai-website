# Bahá’í Community of Wollongong — Static Website Mock-up & Admin Studio

A pared-down, modern static website mock-up created for the **Bahá’í Community of Wollongong** (Illawarra region), aligned with the dignified visual identity of the national Australian Bahá’í Community ([bahai.org.au](https://www.bahai.org.au)).

## Pages Included
- **Home (`index.html`)** — Single-page landing page with **Home**, **About**, **Local Activities** (with scheduled events underneath each card), **Get Involved**, and **Contact**.
- **Events (`events.html`)** — Dedicated sub-site showing specific upcoming gatherings (devotionals, children's classes, youth groups, study circles) with filters by activity and frequency (**Weekly**, **Bi-weekly**, **Every 19 Days**, **One-off**).
- **Newsletter (`newsletter.html`)** — Dedicated **Quarterly E-Newsletter** sub-site with featured preview, searchable archive, full issue reader modal, and subscribe strip.
- **Portable All-in-One (`wollongong-bahai-all-in-one.html`)** — Single-file version containing all three pages and the complete Admin Studio CMS.
- **Launcher (`open-website.bat`)** — Double-click to open `index.html` in your default browser.

## Admin Login
Access Admin Studio via:
1. Click **Admin Login** in the footer
2. Press **`Ctrl+Shift+A`** (or `Cmd+Shift+A` on macOS)
3. Add **`#admin`** to the end of the URL

Default credentials: `admin` / `wollongong`, `fazel` / `wollongong`, or `meiling` / `wollongong`.

### Key Admin Features
- **Live Edit ON by default:** Click any heading, paragraph, button label, quote, placeholder title/subtitle/caption, form label, event detail, or newsletter article to edit it directly on the page.
- **Events Scheduling (`Events` tab or `+ Add Event` on any activity card):** Add Date, Time, Location, Host, Notes, and Frequency (**One-off**, **Weekly**, **Bi-weekly**, or **Every 19 Days**).
- **Media & Consent:** Click **Edit Photo & Consent** on any placeholder image to upload a local photo (auto-compressed), paste a URL, or mark **Subject Consent Verified**.
- **Design & Settings:** Customize colors, fonts, header emblem visibility, navigation links, social links, admin users, or toggle **Site Notice / Full Archive Screen**.
- **Newsletter CMS:** Create, edit, feature, publish/draft, and delete quarterly issues and articles.
- **Saving & Publishing:** In this static mock-up, edits save live to your browser (`localStorage`). Use **Backup -> Download Updated Single-File Website (.html)** or **JSON Backup** to share/publish changes. For true multi-user live saving on a domain, connect `CMSStore` to a free cloud store (e.g., Supabase/Firebase) or a tiny save endpoint on existing WordPress hosting.
