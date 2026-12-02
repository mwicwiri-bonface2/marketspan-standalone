# Marketspan

Cross-border payments advisory website, built with Vite, React, TypeScript, TanStack Router and Tailwind CSS. The one-page design supports light/dark appearance, in-page navigation, two services (cross-border payments and UAE Business Setup), one enquiry form that emails the business and a separate WhatsApp contact option.

It is a standard client-side React single-page app: `npm run build` produces static files (`index.html`, hashed `.js` and `.css` files and images) that any static host can serve.

## Local development

Requires Node.js 22.12+ (or a newer supported LTS). Bun also works; use whichever package manager you prefer, and commit only one lockfile.

```sh
npm install
npm run dev
```

The dev server runs at http://localhost:5173.

## Checks

```sh
npm run test        # unit tests (Vitest)
npm run lint        # ESLint + Prettier
npm run typecheck   # TypeScript
```

Review the lockfile against current dependency advisories after package updates. The `overrides` block in `package.json` pins patched versions of transitive dependencies (Seroval, js-yaml, source-map-js, shell-quote, rolldown); do not remove them until the resolved versions stay patched.

## Production build and deployment

```sh
npm run build     # writes the site to dist/
npm run preview   # serves dist/ locally to check the production build
```

`dist/` contains `index.html` plus `assets/` with the hashed JavaScript, CSS and image files. Upload the contents of `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3 + CloudFront, nginx, and so on). Typical host settings:

| Setting           | Value           |
| ----------------- | --------------- |
| Build command     | `npm run build` |
| Output directory  | `dist`          |
| Node.js version   | 22.12 or newer  |

Because routing happens in the browser, configure the host to serve `index.html` for unknown paths so deep links and refreshes work (a "single-page app" or "history fallback" option on most hosts). For nginx, that is `try_files $uri /index.html;`.

### Opening `dist/index.html` directly

The build is configured so `dist/index.html` also works when double-clicked, with no server: asset paths are relative, the app ships as one classic script, and routing stays in memory on `file://`. Keep the `dist/` folder together (the HTML needs the `assets/` folder beside it). The Google Fonts stylesheet still loads from the internet; offline, the page falls back to system fonts.

After deploying, repeat the enquiry-form (including a real test enquiry), chat, WhatsApp, navigation, theme and mobile checks on the live URL.

## Public configuration and secrets

`src/config/site.ts` holds public business details, including the one contact number used by the footer and every WhatsApp link. The WhatsApp contact is intentionally visible to visitors. No private API key or database credential is required.

Never place private credentials in browser code, `VITE_*` variables, assets or the repository: everything in a client-side build is public. Integrations that need secrets must run on a separate backend.

## Enquiry form

The form collects full name, email (business or personal), an optional company, a required topic (Cross-border payments, Choosing a payment partner, API integration planning, UAE Business Setup, Other), a description of what the visitor needs and an optional phone number. The "Discuss your payment needs" and "Discuss your UAE setup" buttons pre-select the topic in this same form through `requestEnquiryTopic` in `src/lib/enquiry.ts`; visitors can change it. Phone numbers from any country are accepted (7 to 15 digits, with optional `+`, spaces, dashes and brackets). The phone number becomes required only if the visitor ticks "Please call me back".

The form sends each enquiry with Axios as JSON to `POST /api/v1/enquiries/` on the same server that hosts the site (relative URL, no external address). Fields (exact serializer names): `full_name` (≤120), `email` (≤254), `company` (≤150), `topic` (required; one of the exact `Enquiry.Topic` stored values: `cross-border-payments`, `choosing-a-payment-partner`, `API-integration-planning`, `UAE-business-setup`, `Other`), `description` (10–5,000, the visitor's own text only), `company` may be an empty string, `phone` (≤32, required when `callback_requested` is true), `callback_requested` (default false), `hp_website` (hidden honeypot, always sent). The base path lives in `src/config/site.ts` (`apiBaseUrl`, `enquiry.path`).

- **2xx** → the confirmation message is shown.
- **400/422** with field errors (e.g. `{"email": ["Enter a valid email."]}`, or nested under `errors`) → the messages appear under the matching fields.
- **429** → "too many enquiries" notice; **other errors / no connection** → error box with the WhatsApp fallback. The visitor's input is kept.
- Requests send cookies and the `csrftoken` cookie as `X-CSRFToken`, so Django's CSRF protection works if enabled.

For local development against a backend on another port, add a Vite `server.proxy` entry for `/api`.

### Behavior

- The confirmation ("Thanks for reaching out to Marketspan. We've received your enquiry and will be in touch within 48 hours.") appears only after the backend accepts it. On any failure the visitor sees an error, keeps what they typed, and can use the WhatsApp link.
- WhatsApp is a separate contact option (a button under the form, the floating button and the footer link). The form never uses WhatsApp.
- Client-side spam protection (hidden honeypot field, three-second fill delay, ten-minute duplicate window, three-enquiry burst limit) is best effort and bypassable by clearing storage; rely on the form service's filtering for real protection.
- Opened from the file system (`file://`), the form still posts to the service over the internet; it needs a connection like the chat and fonts do.

## Theme and accessibility

Theme controls share state. The initial appearance follows a saved choice or the operating system; when storage is blocked, the current page can still change themes. A small script in `index.html` applies the saved theme before first paint to avoid a flash. Transparent SVG logos match the active theme.

The site is rendered in the browser, so JavaScript is required for all content. Reduced-motion preferences suppress continuous and transform motion. Recheck keyboard navigation, touch targets and both themes after design changes.

## SEO

Page title, description, social metadata and Organization structured data live in the `<head>` of `index.html`, so crawlers and link previews see them without running JavaScript. Do not invent partner claims, business addresses or public domains.

Once the public domain is known, add an absolute canonical link and `og:url` to `index.html` (never a bare `/`, which Vite tries to read as a file), add a `sitemap.xml` to `public/`, and reference it from `public/robots.txt`. Existing robots.txt rules allow crawling.

## Images

The hero image is `src/assets/bridge-platforms.jpg` (1920×1280, 3:2); Vite fingerprints it into `dist/assets/` at build time. It is a 3D-rendered illustration (two white platforms joined by a blue bridge) in the site's palette. The left edge is kept pale because the desktop hero fades it into the page background. To replace it, keep the 3:2 ratio and the file name, or update the import in `src/components/site/Sections.tsx`.
