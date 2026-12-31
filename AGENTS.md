# AGENTS.md

Instructions for coding agents working in this repository. Human-facing setup is in [README.md](README.md); the visual specification is [docs/design.md](docs/design.md).

## Project

- English technical blog at `https://blog.koji-1009.com`, moved from Medium.
- Astro, fully static output, no adapter. Served by Cloudflare Workers static assets (`cloudflare.config.ts`) through Workers Builds, which builds and deploys with the `cf` CLI (`cf build`, then `cf deploy --prebuilt`; `cf previews deploy` alone for previews). `cf build` runs `astro build` and writes `dist/` to `.cloudflare/output/`; it needs `output: "static"` written in `astro.config.mjs`, although that is Astro's default. Do not run `cf migrate` or `cf init`: they add the `@astrojs/cloudflare` adapter, which a static site does not need and whose default `workerd` prerendering cannot load `sharp`.
- Look up Astro APIs in the official documentation (https://docs.astro.build) before using them; do not write them from memory. Astro 7 renders Markdown with Sätteri, not remark/rehype.

## Architecture

Follow [Crumple Zone Architecture](https://github.com/koji-1009/crumple-zone-architecture): the `crz` skill when writing Astro code and the `sieve` skill when styling. Both come in the `crz` Claude Code plugin from that repository's marketplace, enabled for this project in `.claude/settings.json` and invoked as `/crz:crz` and `/crz:sieve`; update it with `claude plugin update crz@crumple-zone-architecture`. Other agents can read the same guidance in that repository's `skill/crz.md` and `skill/sieve.md`. No page depends on the request, so every page is prerendered (`output` stays `'static'`, with no adapter). The parts of CRZ for on-demand rendering (middleware, Actions, sessions, flash messages, `500.astro`, Server Islands, partial-failure banners) do not apply; its rule for build-time failure does: a source's failure is never baked into a page as an error state (see `LinkCard` under Content).

```
src/
  content.config.ts            — posts collection schema
  content/posts/<slug>/        — index.md (or index.mdx) and its images
  assets/                      — site-wide images (the author's avatar)
  pages/                       — routes: skeleton and composition only; per-page styles in _<page>.module.css
  layouts/                     — Base (document, header, footer), Post (post page), Page (Markdown pages such as pages/about.md)
  components/                  — site-wide components (SiteHeader, SiteFooter, PageHeader, Byline)
  features/posts/
    data/posts.ts              — the only reader of the posts collection; called from frontmatter and endpoints
    data/linkPreview.ts        — build-time fetch of a linked page's Open Graph tags and image, for LinkCard
    components/                — post display (Timeline, PostMeta, TagList, Prose, Compare, LinkCard)
  features/og/
    data/ogImage.ts            — renders Open Graph images (satori → sharp PNG); called from the og endpoints
  shared/lib/                  — generic utilities (dates) and site constants
  styles/                      — tokens.css, global.css
```

Extract every nameable section into a component with its own `*.module.css`; keep inline HTML for the skeleton only.

## Decisions

- **Site URL** is set only in `site` in `astro.config.mjs`. Never hard-code it elsewhere; derive it from `Astro.site` / `context.site` (this is why `robots.txt` is an endpoint, not a file in `public/`).
- **Language**: English only, but keep URLs and layouts free of a language segment so that `/ja/` can be added later.
- **Client JavaScript**: none. Dark mode follows `prefers-color-scheme` only; there is no toggle and no client state.
- **Syntax highlighting**: Astro's built-in Shiki with `github-dark-default` in both colour schemes (code blocks are always dark). Shiki bundles its languages, so any of them can be used in a post; the ones in use so far are `dart`, `bash`, `js`, `ts`, `tsx`, `astro`, `html`, `yaml`, `json` and `text`. Do not add highlighting packages.
- **Styling**: CSS Modules + CSS custom properties. No Tailwind and no Astro scoped `<style>`.
  - `src/styles/tokens.css`: design tokens.
  - `src/styles/global.css`: base fixes, body typography, links and focus. Loaded on every page, so nothing page-specific goes here.
  - `src/features/posts/components/Prose.module.css`: Markdown body, loaded on post pages only.
  - Component-specific styles: one `*.module.css` per component, next to it.
  - Only tokens defined in `docs/design.md` exist; do not invent token names.
- **Linting and formatting**: Biome (`biome.json`), pinned exactly.
  - It covers everything except SVG and `.claude/`. Support for `.astro` files is experimental and enabled under `html`.
  - In `.astro` files, write a space between text and an inline element as `{" "}` when the line is long enough to wrap. The formatter moves the element onto its own line, and Astro drops a line break there from the built page (`maintainer. <a>` became `maintainer.<a>`).
  - Import sorting is on, in `.astro` files too. The order of imports decides the order of the CSS, so no style may depend on it.
- **Package manager**: pnpm 12, pinned exactly in `packageManager`. Do not change `minimumReleaseAge` (pnpm's default refuses versions published less than 24 hours ago); a freshly published version not being installable is expected, not a bug. Build-script approvals are recorded in `pnpm-workspace.yaml` (`allowBuilds`).
- `sharp` is a direct dependency because Astro's image service cannot resolve it through pnpm's isolated `node_modules` otherwise.

## Design rule

`docs/design.md` records the current design and the reason for each decision. It is a record, not a constraint: when the design changes, change the document with it. Use the tokens and spacing scale in `tokens.css` rather than one-off values.

## Content

- Posts: `src/content/posts/<slug>/index.md`; the directory name is the slug. Images live in the same directory.
- A post that needs a component (`Compare` for before-and-after images, `LinkCard` for package and repository links) is `index.mdx` instead (`@astrojs/mdx`, which inherits the `markdown` config, so Shiki settings apply). Keep other posts as `.md`. MDX parses `<` and `{` as JSX, so autolinks like `<https://…>` must be written as `[…](…)`. How to write a post is in README.md ("Writing a post"); keep it in step with the components.
- `LinkCard` fetches the linked page (and its og:image) during the build. A failed fetch must never fail the build: the page falls back to a plain link, the image to a text-only card, each with a `[link-card]` warning in the build log. The image is resized with `sharp` and embedded as a data URI, so the published page makes no request to the linked site; Astro's remote image pipeline is not used because it fetches the image again during image generation and fails the build on an error such as GitHub's 429.
- Schema: `src/content.config.ts`. `draft: true` posts appear in `pnpm dev` only. Always read posts through `getPosts()` in `src/features/posts/data/posts.ts` so drafts are filtered and posts are sorted newest first.
- `src/content/posts/sample-post/` is a draft that exercises every styled element. Use it to check layout changes.
- OGP: images are generated at build time, not drawn by hand. Each post gets `/og/posts/<slug>.png` (date, title and byline) from `src/pages/og/posts/[slug].png.ts`; every other page uses `/og.png` (the site description and byline) from `src/pages/og.png.ts`. Both render through `src/features/og/data/ogImage.ts` with satori. The font (Inter) is fetched during the build from the Google Fonts CSS API (`src/features/og/data/googleFont.ts`), subset with `text=` to the characters each image draws; without a browser User-Agent the API serves TrueType, which satori reads (it cannot read WOFF2). The system fonts are no option: the Workers Builds image (Ubuntu 24.04) installs no font package of its own, and its only fonts come in through `libvips-dev` → `libfontconfig1` → `fontconfig-config`, whose first font alternative is `fonts-dejavu-core`, which looks nothing like the site's system UI font. A `/ja/` edition needs only a Japanese family there. Unlike `LinkCard`, a failed font fetch fails the build: an image cannot be drawn without a font, and a failed Workers Build leaves the deployed site as it was.

## Commands

```bash
pnpm dev            # dev server; use `astro dev --background` for a background server,
                    # managed with `astro dev stop|status|logs`
pnpm check          # type check (CI runs this)
pnpm lint           # lint and check formatting with Biome (CI runs `pnpm biome ci`)
pnpm format         # format with Biome
pnpm build          # static build into dist/ (CI runs this)
pnpm preview        # serve dist/
```

CI (`.github/workflows/ci.yml`) installs dependencies through `pnpm/setup` and runs `pnpm biome ci`, `pnpm check` and `pnpm build` on every pull request.

## Quality bar

- No layout breakage from 320px wide.
- Keyboard focus is always visible.
- Body text, secondary text, links and code comments meet WCAG AA contrast.
- Pages look complete with no JavaScript.
- Lighthouse Performance, Accessibility and SEO are 95 or above.

## Out of scope for now

Automatic cross-posting to dev.to, full-text search, and the Japanese edition (`/ja/`). When cross-posting to dev.to, point its `canonical_url` at this site.
