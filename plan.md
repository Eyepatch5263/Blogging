# Inkwell — implementation and design plan

## Product and implementation

Replace the existing Vite/React SPA plus Express server with one Next.js App Router application. Use TypeScript for all application, API, configuration and shared-library source (`.ts`/`.tsx`); Next's build pipeline remains responsible for bundling and emitting runtime JavaScript. The app runs on Node.js. Public blog APIs become App Router route handlers; database access stays on the server through the existing MongoDB/Mongoose content model. Preserve the existing blog collections and Editor.js payload format. Use Auth.js sessions with new credentials rather than carrying forward the old password-hash format, and support Google sign-in through Auth.js when OAuth credentials are configured. Keep secrets in project runtime configuration only; remove leaked credential artifacts from the checked-in tree and document the need to rotate anything exposed in public history.

Retain the existing feature set: home feed, trending stories, category and text search, author lookup/profile, article detail and related stories, Editor.js create/edit/publish/draft flows, likes, threaded comments, notifications, account/profile editing and owned-post management. Preserve the existing API payload semantics where practical while making route handlers validate input, authorize ownership server-side, protect drafts, use safe search patterns, and return consistent errors. Replace cross-origin API calls and Nginx-served Vite output with the same-origin Next.js Node runtime; add a route manifest for the real page routes.

### Project structure

- `src/app/`: App Router pages, shared layouts, loading/error/404 states, and typed route handlers under `api/`.
- `src/components/`: reusable navigation, editorial feed/story cards, search, filters, profile, comments, notifications, auth forms, and management UI.
- `src/lib/`: MongoDB/Mongoose connection and models, Auth.js configuration/session helpers, password hashing, validation, API response helpers, and shared domain utilities.
- `src/types/`: shared domain and session types.
- `public/`: site icon/brand assets and `manus-routes.json`.
- Root configuration: strict TypeScript, Tailwind, Next, pinned package manager and reviewed pnpm lifecycle policy; no client-side secret-bearing `.env` files.

## Design direction

Three plausible directions and low-tail style-selection weights: a quiet literary journal with warm paper and ink (0.07); a crisp Swiss publishing desk in black and white (0.04); a dark cinematic reading room with one saturated accent (0.08). **Chosen: the quiet literary journal**, aligned with the request for professional, clean, non-generic UI.

- **Design Movement:** Contemporary editorial publishing, using the calm hierarchy of a literary journal rather than a generic SaaS dashboard.
- **Core Principles:** Reading-first type hierarchy; generous but purposeful whitespace; clear navigation and category context; strong contrast and visible focus states.
- **Color Philosophy:** Use the brief's light palette: background `#F7F5F0`, surface `#FFFFFF`, text `#242522` / `#77766F`, accent `#B66F55`, border `#E5E0D7`, hover `#EEEAE2`. Dark mode is independently designed: background `#171816`, surface `#22231F`, text `#EEECE5` / `#A5A49B`, accent `#D18A6D`, border `#383A34`, hover `#2B2C27`; no pure black or simple inversion. Maintain comfortable contrast, layered surfaces and restrained accent use.
- **Layout Paradigm:** Make the home route a story-first editorial feed, with a featured story, latest writing, topics and a restrained trending rail. Keep navigation compact. Give the writing studio a centered ~800px canvas and the long-form reader a 680–740px measure; reflow all columns and controls cleanly on phones.
- **Signature Elements:** A restrained Inkwell wordmark and open-page mark; discreet terracotta accents and warm hairline dividers; consistent, rounded cover-image windows and numbered story metadata without wrapping everything in cards.
- **Interaction Philosophy:** Search and category changes are reversible; formatting tools are touch-ready; draft autosave reports truthful status; publish and save actions stay in the writing header; cover images are optional; forms explain validation close to the field.
- **Animation:** Use Framer Motion only for short enter/exit, tab and menu transitions. No perpetual motion, cursor-following decoration, exaggerated spring effects, or motion that competes with reading. Honor reduced-motion preferences.
- **Typography System:** Playfair Display for editorial display headings and writing titles, Inter for body/UI/metadata, with generous line-height and a 680–740px long-form reading measure.
- **Brand Essence:** Inkwell is an independent editorial home for readers and writers who value thoughtful stories; positioning: “Stories worth your time.” Personality: considered, curious, welcoming.
- **Brand Voice:** Headlines are specific and editorial; controls are plain and helpful. Preserve the tagline “A little room to think.” Homepage support copy: “Ideas that stay with you. Perspectives that make you think. Stories written by people who have something to say.” Example lines: “A good story starts with a point of view.” “Keep reading, at your own pace.”
- **Wordmark & Logo:** A custom `inkwell` wordmark with a small open-page/bookmark mark; use the repository's existing logo asset if it suits the palette, otherwise render a simple original inline SVG mark.
- **Signature Brand Color:** Muted terracotta `#B66F55`, used as a selective accent for calls to action, active states and small editorial details.

## Stack and constraints

Next.js App Router, React, TypeScript, Node.js route handlers, Auth.js, existing MongoDB/Mongoose collections, Tailwind CSS, Framer Motion, and RuneIcons React. Use Wensity or React Bits as a source of restrained interaction patterns where a fit exists, rather than importing effects that conflict with the reading-first direction. Existing Cloudinary article/profile image URLs remain supported; upload credentials are runtime-only. Do not use committed credential files or expose their contents. For the current requested design refinement, work directly in the repository explicitly supplied by the user, `Eyepatch5263/Blogging`, preserving its existing routes and runtime.

## Current request — responsive editorial refinement

Redesign the complete visual experience—not only its colors—as an editorial publication paired with a focused writing studio. Use the brief's exact warm light/dark palette and semantic shared tokens; Playfair Display with Inter; compact accessible Explore/Write/Search navigation; the approved “Stories worth your time.” hero, exact supporting copy and Explore Stories/Start Writing CTAs; interest topics, real-data featured/latest/popular discovery, community/footer; title/author/topic/content search; and meaningful empty states. Keep article reading around 680–740px with 18–19px body text, progress, comfortable block hierarchy and all existing Mermaid/table/code/image/comment/like/related behaviors. Keep the editor around 800px with device-uploaded optional cover, topics, top-right draft/publish actions, truthful autosave, word/read-time status and current same-origin API/content contracts. Apply an intentionally responsive design to every route (including auth, author, dashboard, notifications and settings), persist theme choice with system default and no flash, honor reduced motion, and preserve all existing data, routes, auth, APIs and publishing behavior.

## Current request — device-uploaded cover images

Replace the editor's cover-image URL text field with a device file picker. Request a short-lived upload signature from an authenticated API route, then send the image directly from the browser to the Cloudinary cover folder so Vercel does not proxy the file body. Keep the API secret server-side. Keep the cover optional; show upload progress, errors, a preview, and a way to remove or replace it. Save the returned secure URL in the existing MongoDB `banner` field through the existing draft/save/publish flow. Keep rendering sourced from persisted `banner` values: existing page queries already select that field, and `StoryCard`/`StoryReader` already render it. Preserve the separate inline-story image upload behavior.

## Implementation references

- [Tiptap editor overview and MIT license](https://tiptap.dev/docs/editor/getting-started/overview): use the open-source, self-hosted editor core; paid cloud or collaboration features are not part of this build.
- [Tiptap StarterKit](https://tiptap.dev/docs/editor/extensions/functionality/starterkit): provides common text marks and blocks, including bold, italic, underline, headings, lists, links, quotes and code.
- [Tiptap Image extension](https://tiptap.dev/docs/editor/extensions/nodes/image): renders image nodes; uploads remain the app's responsibility and use its authenticated upload API.
- [RuneIcons changelog](https://www.runeicons.com/changelog), [Wensity components](https://ui.wensity.com/components) and [React Bits](https://reactbits.dev): user-requested design references.

## Visual reference notes

- [Anima](https://anima.pratyush.works/) — reference for artwork-led discovery, carefully labeled sections, ranked story cards and a restrained editorial rhythm.
- [Pratyush.works](https://pratyush.works/) — reference for high-contrast editorial typography, concise field notes, clear project framing and thoughtful whitespace.
- [Wensity components](https://ui.wensity.com/components) and [Wensity install guide](https://ui.wensity.com/docs/components) — patterns/source-first components were reviewed; no extra runtime dependency was needed for this refinement.
- [React Bits](https://reactbits.dev/) — animated component patterns were reviewed; Framer Motion already in the app was used for the motion and skeleton states.


## Follow-up design brief

Source: user-provided `/home/ubuntu/upload/pasted_content.txt`. The brief calls for an editorial magazine paired with a distraction-free writing app; a story-led homepage; compact Explore/Write navigation; Playfair Display and Inter; an ~800px editor with top-right publish actions, autosave/read-time status, and an optional cover; and a 680–740px reading measure. It recommends ivory/ink/muted terracotta, restrained borders and shadows, warm independent dark mode, and avoiding glassy effects or excessive gradients. The supplied light/dark color references are respectively `#F7F5F0` / `#171816` canvases, `#B66F55` / `#D18A6D` accents, with layered surfaces and borders; the implementation keeps those warm editorial cues while shifting secondary tones and dark surfaces warmer to honor the user's explicit rejection of green and cool gray.

Supplied visual examples: [TIDE editorial magazine](https://images.openai.com/static-rsc-4/nEhrwX5IcrFJuteylHYL1pjdbRZvIVSNqNyyVWFIM0yB0CvJ0JN32IZvMD5iek9MrE2fOJ1QgCq93S68GaDbicutOLpi5BI2-3uBGLOpqx_FtHPMiMfhxZmx6Gowzq_26t9eFjJXq2-rVfJFBkR_7rJWtszCdJ8OwWiHp1W7nEw6FCisF3qnNm803ilNzW4r?purpose=fullsize), [focused drafting](https://images.openai.com/static-rsc-4/4BVjKpxa5s63j-I62HFcZeuWO6XQ_Wbj63vO7V-HSREc5G_agoT_UEnyaSbiSXALmwVpyTsLwN1sdYzEvDa5qzMqioSzX4vr5CQAePfV-xGR2dIaHBR4obzs_lEPVw2VrOpf8csNsRC4MBLwJX8Phrf9ZZbIQTEL7YhI6E4yJTahJm81PYOhWIog0OeGg_QJ?purpose=fullsize), [Quillr writing UI](https://images.openai.com/static-rsc-4/jxSfvxgqg5Ai24EzTuIDWGidqRI6paDE7ni1vhyc4WfAnvfIW7bEAHpjuHrcMQlH3TOvwyhCXmgG3nDNdCVMvfFm3_GFlthhu0Z47_G2H27xnj7gGn85CtuWdhp6HrmNQ75sB0PNrLmkkp3PHeXKuAzkfs6srPUC4LvTgZ5GHXxxSCyFmMT-7dFdS87Q8jF9?purpose=fullsize), and [Write.as](https://images.openai.com/static-rsc-4/AAGzDgvrWfWtcZ-UETrEwQUsdhb6Tq-lwBIFyQHDv6v8z50cX2Mn2Emu59uNAPtvEl7NpE-En-GPce674gOEwUJ-fmd05LAAUASQZaLuP5rmS0VPqM0wMX_5NKIUAZY1qlvQYN6O6Noz2mOm3DEjd6Mu2WoIaGFibhZ9bsaZDJgRS1dwI-suMjnqMaFQ0aQ?purpose=fullsize). These are inspiration only, not site assets.


## Supplied visual reference archive

All 22 user-supplied JPEGs in the attached archive were inspected. They share editorial-scale serif display headlines, deliberate whitespace, thin rules, quiet metadata, and image-led feature compositions; the mobile references simplify navigation and story hierarchy rather than merely compress desktop grids. Use these as layout and typographic aspiration only. Preserve Inkwell's approved colors, exact copy, logo, data, routes and workflows; do not copy external branding, alternate accent colors, layouts, content or imagery. No reference image is included as a product asset. A durable visual synthesis is saved alongside the supplied archive at `/home/ubuntu/upload/inkwell-reference-summary.txt`.
