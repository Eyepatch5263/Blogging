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
- **Color Philosophy:** Warm chalk and pale stone ground the light theme; a charcoal reading room and soft linen text form its dark counterpart. Deep ink or warm ivory keeps typography confident, while evergreen and a restrained warm highlight mark the brand without loud gradients.
- **Layout Paradigm:** An asymmetrical editorial desk: compact masthead and navigation, a broad featured-story rail, a narrow latest/trending column, and a category index that can move beneath the lead story on small screens.
- **Signature Elements:** A small evergreen open-page glyph in the wordmark; fine hairline dividers and numbered story metadata; article covers treated as quiet photographic windows, not decorative tiles.
- **Interaction Philosophy:** Controls feel immediate and legible; search and category changes are reversible; save/like states are explicit; forms explain validation close to the field.
- **Animation:** Use Framer Motion only for short enter/exit, tab and menu transitions. No perpetual motion, cursor-following decoration, exaggerated spring effects, or motion that competes with reading. Honor reduced-motion preferences.
- **Typography System:** Literary serif display headlines paired with a neutral system sans for navigation, metadata and forms; restrained sizes, generous line-height and readable article measure.
- **Brand Essence:** An independent home for readers and writers who value thoughtful stories; personality: considered, curious, welcoming.
- **Brand Voice:** Headlines are specific and editorial; controls are plain and helpful. Example lines: “A good story starts with a point of view.” “Keep reading, at your own pace.”
- **Wordmark & Logo:** A custom `inkwell` wordmark with a small open-page/bookmark mark; use the repository's existing logo asset if it suits the palette, otherwise render a simple original inline SVG mark.
- **Signature Brand Color:** Evergreen `#315C4D`, used for small actions, tags and emphasis rather than large saturated panels.

## Stack and constraints

Next.js App Router, React, TypeScript, Node.js route handlers, Auth.js, existing MongoDB/Mongoose collections, Tailwind CSS, Framer Motion, and RuneIcons React. Use Wensity or React Bits as a source of restrained interaction patterns where a fit exists, rather than importing effects that conflict with the reading-first direction. Existing Cloudinary article/profile image URLs remain supported; upload credentials are runtime-only. Do not use committed credential files or expose their contents. For the current requested design refinement, work directly in the repository explicitly supplied by the user, `Eyepatch5263/Blogging`, preserving its existing routes and runtime.

## Current request — responsive editorial refinement

Refine the existing visual system instead of replacing the product: preserve the independent literary-journal feel, but improve hierarchy, spacing, color contrast, responsive behavior and empty/loading states across the landing page, story feed, reading view, author/search pages, authentication, dashboard and editor. Use the supplied portfolio and Anima sites as references for clear editorial framing, purposeful metadata, calm contrast and artwork-led presentation. Keep the warm paper, ink and evergreen palette, with a restrained warm highlight for small details. Provide both polished light and dark palettes, respect the system preference before the reader chooses, and persist an explicit theme selection. Use Framer Motion for purposeful entrance, category, menu and skeleton transitions; honor reduced-motion preferences and avoid perpetual decorative motion. Reuse the existing font stack, component architecture and accessible RuneIcons rather than adding unnecessary UI libraries. Fix mobile overflow and touch-target issues, especially in navigation, story controls, editor toolbar and sticky editor actions. Keep all text and content behavior intact and do not change API or database semantics.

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
