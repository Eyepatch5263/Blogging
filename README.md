# Inkwell

Inkwell is a Next.js App Router blogging application with a MongoDB/Mongoose data layer, Auth.js credentials, and a responsive editorial reading and writing experience. Blog content stays in the existing MongoDB collections and the authoring surface saves Editor.js-compatible block data.

## Run locally

Use Node.js 20.9 or newer and pnpm 11. From the project root, install dependencies with `pnpm install`, copy `.env.example` to `.env.local`, fill the required settings, then run `pnpm dev`. Use `pnpm typecheck` and `pnpm build` for validation. Do not commit `.env.local`; it is ignored by Git.

## Runtime configuration

`MONGODB_URI` must point to the existing MongoDB database after its previously exposed credentials have been rotated. `AUTH_SECRET` must be a new random secret for Auth.js. Optional Google OAuth uses `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`; optional story-image uploads use rotated `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` values. Configure values through the managed project's protected secret settings in the hosted environment, not in source control.

The sign-in and signup pages use Auth.js credentials. Google sign-in appears only when its two OAuth values are set. Image URLs can be added directly; uploads require the Cloudinary variables. The rich editor supports bold, italic, underline, strikethrough, headings, paragraph text, ordered and unordered lists, quotes, code blocks, links, images, undo/redo, and topic tags.
