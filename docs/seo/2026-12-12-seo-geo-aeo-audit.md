# OmniTool — SEO, GEO and AEO audit and implementation report

**Date:** 2026-12-12 · **Site:** https://omanitool.vercel.app · **Repo state audited:** `466091c` on `main`
**Scope:** whole site (29 live tool pages, 3 category pages, home, blog, legal pages, API routes), code + read-only live checks.

---

## 1. Executive summary

The SEO plumbing was in better shape than the tools it was pointing at. Lighthouse's SEO score was already 100 on every page tested — and that number hid the real problems:

1. **Eight of 29 live, indexed tools did not do what their pages said.**
   - *Protect PDF* asked for a password and returned an **unencrypted** file labelled "protected".
   - *Compress PDF* displayed an **invented** 10–60% saving whenever it could not shrink the file.
   - *Crop, Repair, Compare PDF* were `setTimeout(2500)` mocks that reported success.
   - *PDF → Word, PDF → Excel, PDF → JPG* failed on every file (pdf.js API 3.11 loading a 4.10 worker; a cdnjs worker URL that 404s).
   - *Unlock PDF* failed on every encrypted file (stock pdf-lib ignores the password option).
   - *HTML → PDF* posted the file to an API route that does not exist — and would have uploaded it on a site whose promise is "never uploaded".
   - *Split PDF* did not split; it duplicated Extract Pages (cannibalisation).
2. **A command-injection vulnerability** in `/api/media/scrape`: the visitor's URL was interpolated into a shell command. The route also fetched any address, including private networks (SSRF).
3. **Indexing defects on the live site:** the sitemap listed two category URLs that return 404; `/blog` and the blog post declared the **homepage** as their canonical; the site-wide title claimed "55 tools" when 29 exist.
4. **25 of 29 tool pages had no server-rendered instructions or FAQ**, no breadcrumb markup, and their H1 lived inside a client component with undefined CSS variables.

All of the above are fixed locally, tested, and **not deployed**. Every tool page now ships a server-rendered H1, intro, numbered how-to, tool-specific FAQ, related links and consistent JSON-LD, generated from one content module that an automated test suite keeps honest.

The site's strongest asset for both search and AI answers is a claim competitors mostly cannot make: files are processed in the browser and never uploaded. The top results for "merge pdf online free" (Adobe, Smallpdf, Cloudinary, ezgif) all upload to their servers. That claim is now true across every file tool, stated precisely where it has exceptions, and guarded by a test.

---

## 2. Current status (after this change set)

| Area | Before | After |
|---|---|---|
| Tools that work as described (browser-verified) | 21 / 29 | 29 / 29 claims accurate; 12 rebuilt/fixed tools browser-tested |
| Tool pages with server-rendered how-to + FAQ | 4 / 29 | 29 / 29 |
| Sitemap URLs returning non-200 | 2 | 0 (test-enforced) |
| Pages with wrong canonical | 2 (blog → homepage) | 0 (test-enforced) |
| JSON-LD on tool pages | SoftwareApplication (+FAQ on 4) | WebApplication + BreadcrumbList + FAQPage, shared `@id`s |
| Site-level entities (Organization/WebSite) | none | on homepage |
| Category pages | no schema | CollectionPage + ItemList + BreadcrumbList; thin category `noindex,follow` |
| Automated SEO checks | 0 | 20 SEO tests + 39 tool/security tests |
| Third-party requests during PDF tools | unpkg/cdnjs | none (worker self-hosted) |

**Scores.** No composite "SEO score" is given: such numbers are subjective and are not search-engine metrics. Lighthouse category scores are reported in §10 strictly as lab diagnostics.

---

## 3. Technical SEO findings

Priority scale: Critical (actively harming users/indexing or a security hole) · High · Medium · Low.

| ID | Affected | Issue & evidence | Impact | Priority | Status | Verification |
|---|---|---|---|---|---|---|
| T-01 | `/api/media/scrape` | URL interpolated into `exec(\`python … "${url}"\`)` — `$(…)` executes inside double quotes. Also unrestricted `fetch` (SSRF incl. 169.254.169.254). | Security; site trust | **Critical** | **Fixed**: subprocess removed, `scripts/downloader.py` deleted; http(s) on 80/443 only; private/loopback/link-local/metadata blocked, re-checked on every redirect; 8 s timeout; 3 MB cap | `publicUrl.test.ts` (25 cases); local POSTs: 127.0.0.1, metadata IP, localhost, `file:` → 422; injection payload treated as plain path |
| T-02 | `/sitemap.xml` | Listed `/tools/category/text` and `/tools/category/developer`; both 404 live (`curl` 404). Cause: iterated `CATEGORIES`, not active ones. | Crawl waste, Search Console errors | High | **Fixed** | `seo.test.ts › only lists routes that exist` |
| T-03 | `/blog`, `/blog/best-pdf-tools-2024` | Live `<link rel="canonical" href="https://omanitool.vercel.app">` — inherited from root layout's default canonical. | Blog effectively de-indexed in favour of home | **Critical** | **Fixed**: no default canonical; blog pages set their own | HTML audit: canonical ok; test `sets no canonical by default` |
| T-04 | Root layout | Title "55 free file tools" (29 exist); description mentions JSON formatter (not built). | Misleading SERP snippet | High | **Fixed**: neutral default; counts computed | HTML audit |
| T-05 | Sitemap | `lastModified: new Date()` on every URL every build; `priority`/`changefreq` (ignored by Google). | Crawlers learn to ignore lastmod | Low | **Fixed**: only blog posts carry a real date | test |
| T-06 | `robots.ts` | Hard-coded second copy of origin; `/api/` crawlable. | Drift risk | Low | **Fixed**: uses `SITE_URL`; `Disallow: /api/` | test |
| T-07 | `/tools/category/generator` | One tool → thin listing page, indexable. | Thin content | Medium | **Fixed**: categories with < 3 tools are `noindex, follow` and out of sitemap (rule in registry) | HTML audit shows `noindex, follow` |
| T-08 | `constructMetadata` | `noIndex` also set `nofollow`. | Link equity stops at noindex pages | Low | **Fixed** | test |
| T-09 | Blog post JSON-LD | Publisher logo `https://omnitool.vercel.app/logo.png` — wrong domain, file does not exist. | Invalid entity data | Medium | **Fixed**: shared Organization `@id`, real logo | HTML audit |
| T-10 | Blog post | Links to `/tools/pdf` (308 redirect). | Redirect hop | Low | **Fixed** | link test |
| T-11 | Legacy clients | Hard-coded links to retired `/tools/format-converter`. | Redirect hops / soft relevance loss | Low | **Fixed** (sidebars removed; ToolShell supplies related links) | `internal links` test |
| T-12 | URLs | Trailing slash → 308 to no-slash; uppercase → 404; `?utm_*` → 200 with self-canonical. | — | — | OK as is | live curl |
| T-13 | Rendering | All tool pages statically prerendered (`○`); content now server-rendered, interactive part hydrates. | — | — | OK | build output |
| T-14 | IndexNow | Not implemented. Bing/Yandex support it; Google does not. | Faster Bing discovery | Low | Not done — needs a key file and a deploy hook; low value at 38 URLs | — |
| T-15 | Domain | Production lives on `*.vercel.app`; brand is "OmniTool", host is "omanitool". | Brand/entity consistency, trust, portability | High | **Owner decision** (see §16) | — |

---

## 4. Individual tool page audit

Every page now follows the same server-rendered structure: breadcrumb → H1 (tool name) + one-sentence description → the tool → *How to use* (numbered) → *common questions* (FAQ) → sidebar (privacy note specific to the tool, related tools). Copy lives in `src/lib/tools/content.ts`.

| Tool | Functional finding | Fix | Browser test (local prod build) |
|---|---|---|---|
| Merge PDF | Worked; heavy (dnd-kit + pdf-lib eager) | Page content | ✅ merged 2 files |
| Split PDF | Extracted selected pages to one file (= Extract Pages) | **Rebuilt**: every N pages / custom ranges → separate files or ZIP | ✅ 3 files from 3 pages |
| Remove / Extract Pages, Organize, Rotate | Worked. Organize had no rotation and Rotate had no "rotate all", despite descriptions | Descriptions corrected | not re-tested (unchanged logic) |
| Compress PDF | **Fake savings displayed** | **Rebuilt** lossless; shows true size; returns original if not smaller | ✅ |
| Repair PDF | **Mock** | **Rebuilt**: lenient parse + per-page salvage + report | ✅ "Recovered 3 of 3 pages"; unit test with corrupted xref |
| OCR PDF | Silent 5-page cap; claimed "searchable" output (gives .txt) | Cap raised to a stated 30; copy says .txt, English | not re-tested |
| Compare PDF | **Mock**, single file | **Rebuilt**: two files, word diff, highlighted | ✅ "3 words added, 3 removed" (expected) |
| JPG → PDF | WebP advertised but crashed (`embedJpg`) | WebP → lossless PNG | ✅ WebP converted |
| Word / Excel → PDF | Worked | Content moved to module | — |
| HTML → PDF | **Broken; would have uploaded** | **Rebuilt** in-browser | ✅ |
| Scan to PDF | Worked | Page content | — |
| PDF → JPG | **Broken** (404 worker); silent 5-page cap | Shared worker; all pages | ✅ 3 page images |
| PDF → Word / Excel | **Broken** (worker version mismatch) | Shared worker | ✅ .docx / .xlsx produced |
| Crop PDF | **Mock** | **Rebuilt**: mm margins, crop box; FAQ warns crop ≠ redaction | ✅ |
| Page numbers, Watermark | Worked. Title claimed image watermarks | Title corrected | — |
| Annotate PDF | pdf.js editor; claimed "rectangles" and "flatten" | Description matches editor (text, ink, highlight, image) | — |
| Protect PDF | **Returned unencrypted file** | **Rebuilt** with AES-256 (`@cantoo/pdf-lib`), confirm field, permissions | ✅ in browser; unit test: pdf.js refuses to open without/with wrong password, opens with right one |
| Unlock PDF | **Always failed** | `@cantoo/pdf-lib` decrypt | unit test round-trip |
| Sign PDF | Fixed bottom-left of last page; description implied placement | Description and FAQ state it; FAQ explains not a certificate signature | — |
| Image Resizer / Compressor | Single JPG/PNG; descriptions said batch / WebP | Descriptions corrected | — |
| Background Remover | Downloads model from staticimgly.com; page claimed "works offline" | `remoteAssets` flag → page states the download, drops offline claim | — |
| Page Media Extractor | Claimed Facebook/Instagram/Amazon, "unlimited"; security hole | Claims removed; FAQ says these platforms are unsupported; T-01 fix | ✅ route checks |

All 12 browser-tested tools made **zero third-party network requests** and produced no page errors.

**Reusable template for a new tool:** add the registry entry → add a `content.ts` entry → `page.tsx` is 14 lines using `toolPage(id)` and `<ToolShell>`. `seo.test.ts` fails until the content exists, is unique and within length limits, and until the page uses the shell.

---

## 5. Keyword-to-URL mapping

**Access limitation:** no Search Console, Ahrefs, Semrush or keyword-volume source was available. Volumes, difficulty and current rankings are therefore **not given**; nothing here is estimated. Mapping is by search intent, from the query patterns in the brief and from observed live results.

| URL | Primary query | Secondary / long-tail | Intent |
|---|---|---|---|
| /tools/pdf-merger | merge pdf | combine pdf files, merge pdf without uploading | transactional |
| /tools/split-pdf | split pdf | split pdf into single pages, split pdf by range | transactional |
| /tools/remove-pages | delete pages from pdf | remove pages from pdf | transactional |
| /tools/extract-pages | extract pages from pdf | save selected pages of pdf | transactional |
| /tools/organize-pdf | rearrange pdf pages | reorder pdf pages | transactional |
| /tools/rotate-pdf | rotate pdf | rotate pdf and save permanently | transactional |
| /tools/compress-pdf | compress pdf | reduce pdf file size, compress pdf without losing quality | transactional |
| /tools/repair-pdf | repair pdf | fix corrupted pdf, recover damaged pdf | transactional/problem |
| /tools/ocr-pdf | ocr pdf | extract text from scanned pdf, image to text | transactional |
| /tools/compare-pdf | compare pdf | find differences between two pdfs | transactional |
| /tools/jpg-to-pdf | jpg to pdf | png to pdf, webp to pdf, images to pdf | transactional |
| /tools/word-to-pdf | word to pdf | docx to pdf | transactional |
| /tools/excel-to-pdf | excel to pdf | xlsx to pdf, csv to pdf | transactional |
| /tools/html-to-pdf | html to pdf | convert html file to pdf | transactional |
| /tools/scan-to-pdf | scan to pdf | phone camera document scanner | transactional |
| /tools/pdf-to-jpg | pdf to jpg | pdf to image, convert pdf pages to jpg | transactional |
| /tools/pdf-to-word | pdf to word | pdf to docx, editable word from pdf | transactional |
| /tools/pdf-to-excel | pdf to excel | pdf table to excel, pdf to csv | transactional |
| /tools/crop-pdf | crop pdf | trim pdf margins | transactional |
| /tools/add-page-numbers | add page numbers to pdf | number pdf pages | transactional |
| /tools/add-watermark | watermark pdf | add text watermark to pdf, draft/confidential stamp | transactional |
| /tools/edit-pdf | annotate pdf | add text to pdf, highlight pdf | transactional |
| /tools/protect-pdf | password protect pdf | encrypt pdf aes-256 | transactional |
| /tools/unlock-pdf | remove password from pdf | unlock pdf | transactional |
| /tools/sign-pdf | sign pdf | draw signature on pdf | transactional |
| /tools/image-resizer | resize image | resize jpg/png to pixels | transactional |
| /tools/image-compressor | compress image | reduce jpg size | transactional |
| /tools/background-remover | remove background from image | transparent png | transactional |
| /tools/media-downloader | extract images from web page | download images from website | transactional |
| /tools/category/pdf | free pdf tools | pdf tools without upload | navigational/commercial |
| /tools/category/image | free image tools | — | commercial |

**Modifier strategy.** "without uploading", "in your browser", "free" and "no sign-up" are all supported by the code and are used in titles and descriptions. "Unlimited" is not used: memory limits are real. "Secure" is used only for Protect PDF, where it is specific (AES-256).

**Cannibalisation resolved:** Split vs Extract Pages (Split now actually splits; each FAQ explains the difference). Remove Pages vs Organize remains an intentional overlap with distinct intents (delete by number vs visual reorder).

---

## 6. Architecture assessment

- **URL hierarchy:** `/tools/{slug}` and `/tools/category/{id}`. This is flat, stable and fine at this scale; no migration is recommended (existing URLs are indexed).
- **Click depth:** every tool is 1 click from the homepage (category grids) and from the header mega-menu; the footer links popular tools.
- **Internal linking:** ToolShell links each tool to up to 4 related tools (same group first) plus its category. Categories cross-link each other. All in-content links to tools are test-checked against the registry.
- **Topical clusters:** PDF (Organize / Optimize / Convert to / Convert from / Edit / Security) and Image. Text, Developer and Generate categories exist in the registry but are hidden until tools ship (already the design).
- **Orphans:** none. Every live tool appears in the registry, which drives nav, sitemap and category pages.

## 7. Content gap analysis

- **Done:** every tool now answers what it does, how to use it, its limits, and where processing happens.
- **Gaps (not created — they need real expertise or data):**
  - Explainers that answer common questions and are citable: "Is it safe to upload PDFs to online tools?", "Lossless vs lossy PDF compression", "Crop is not redaction", "What PDF password protection actually protects". Write these from the tool behaviour already documented in `content.ts`.
  - Original data: a small, reproducible benchmark of compression results on a public PDF corpus would be the most citable asset the site could own.
- **Blog:** one post. Its title says "10 Best" but it lists 4 tools, and it is dated 2024 — **owner should correct or retitle** (not edited here, as it is editorial content).

## 8. Competitor analysis (limited)

Only live search results for three queries were checked; no backlink or traffic data was available.

- *merge pdf online free*: Adobe Acrobat online, Smallpdf, Cloudinary, ezgif. All process on their servers (their own pages mention TLS and deleting files after an hour).
- *compress pdf without uploading*: W3Schools' in-browser compressor, developer how-tos (dev.to, freeCodeCamp), a "100% local" Chrome extension. This niche exists and is contested by small sites, not by the big brands.
- *remove background from image free*: Adobe Express, Pixlr, Cloudinary, Icons8, Depositphotos. All upload-based.

**Implication:** OmniTool cannot out-authority Adobe on head terms soon. The realistic wedge is the **privacy/local-processing** modifier and the long tail, backed by a verifiable claim (the byte counter, the offline test).

## 9. Structured data assessment

| Page type | Markup now | Notes |
|---|---|---|
| Home | `Organization` + `WebSite` (`@graph`, `@id`s) | No SearchAction: there is no search results URL |
| Tool | `WebApplication` (`@id …#app`, `isPartOf` WebSite, `publisher` Organization, free Offer) + `BreadcrumbList` + `FAQPage` | **No ratings** (an earlier fabricated 4.8★/1,250 was already removed). Without real reviews, Google's software rich result is not available; markup is still valid, accurate entity data |
| Category | `CollectionPage` + `ItemList` + `BreadcrumbList` | |
| Blog post | `BlogPosting` with shared publisher | |

**Rich-result eligibility vs validity.** Since 2023 Google shows FAQ rich results only for authoritative government and health sites, so `FAQPage` here will not produce a rich result. It is kept because it exactly mirrors visible content and helps machine readers. Breadcrumb rich results are eligible. All JSON-LD parsed as valid JSON in the HTML audit; run Google's Rich Results Test after deploy (not done — requires a public URL).

## 10. Core Web Vitals and performance

**Field data (CrUX, Vercel Speed Insights): not accessed.** Below is **lab data only**: Lighthouse 12, mobile emulation, simulated throttling, local `next start`, 2 runs per page. Lab numbers do not predict real-user CWV, and INP cannot be measured in a lab.

| Page | Perf score | A11y score | LCP (ms) | TBT (ms) | CLS | Script transfer (KB) |
|---|---|---|---|---|---|---|
| / | 0.91 → 0.90 | 0.95 → 0.95 | 3014 → 3220 | 193 → 191 | 0.000 → 0.000 | 491 → 488 |
| /tools/pdf-merger | 0.78 → 0.79 | 0.91 → 0.92 | 4629 → 4791 | 271 → 198 | 0.000 → 0.001 | 449 → 439 |
| /tools/word-to-pdf | 0.86 → 0.91 | 0.96 → 0.96 | 3324 → 3277 | 267 → 120 | 0.007 → 0.008 | 163 → 163 |
| /tools/compress-pdf | 0.82 → 0.83 | 0.95 → 0.96 | 3803 → 4207 | 293 → 153 | 0.000 → 0.008 | 329 → 332 |
| /tools/background-remover | 0.90 → 0.92 | 0.95 → 0.95 | 3349 → 3133 | 157 → 126 | 0.000 → 0.002 | 174 → 176 |
| /tools/category/pdf | 0.89 → 0.89 | 0.96 → 0.96 | 3257 → 3352 | 206 → 169 | 0.000 → 0.000 | 500 → 494 |

Before → after; each value is the mean of 2 runs. Lighthouse SEO category was 1.00 on every page both before and after. Run-to-run noise is large: a first “after” pass taken while other browser tests ran showed TBT up to 3× higher on the first two pages measured. Re-measured on an idle machine, home and Merge PDF matched the baseline, so that spike was a cold-start/run-order artifact, not a regression. Treat differences under ~150 ms TBT or ~400 ms LCP as noise.

Remaining Lighthouse accessibility failures (pre-existing): colour contrast on muted text tokens site-wide, heading order on the homepage, and one unlabelled file input in the legacy Merge PDF UI.

Observations:
- CLS ≈ 0 everywhere (ad slots reserve space; already well handled).
- LCP is dominated by text and fonts on a throttled profile; no image LCP problem.
- The homepage's ~490 KB of script is mostly framework baseline (react-dom, the Next.js runtime). No cheap win there.
- Legacy-UI tools import heavy libraries eagerly (Merge PDF: pdf-lib + dnd-kit). The migrated tools lazy-load their processors (`await import(...)`). Recommendation: migrate the remaining legacy UIs onto `FileWorkbench`.

## 11. AI search visibility (GEO) assessment

**What AI systems can now determine from server-rendered HTML:** brand and purpose (homepage, WebSite/Organization), the full tool list (category ItemLists, `llms.txt`), what each tool does and its limits (description + FAQ), that the tools are free and need no registration, and the privacy model with its exceptions. That last point is stated identically in the privacy policy, the tool sidebars and `llms.txt`.

- **Crawler access:** `robots.txt` allows all agents and disallows only `/api/`. Vercel bot protection or firewall settings were **not accessible** and should be checked so that OAI-SearchBot, PerplexityBot and Bingbot are not challenged.
- **Training vs retrieval:** no opt-out from training crawlers (GPTBot, CCBot, Google-Extended) has been made. That is an owner decision, and the robots file documents how to add it.
- **`llms.txt`:** added at `/llms.txt`, generated from the registry. This is **experimental**. It follows a community proposal that no major AI search provider has committed to using, so treat it as cheap documentation, not a ranking lever.
- **Citations measured:** none. No AI platform queries were run in this session; see the evaluation framework in §15.

## 12. Recommended new tools

The registry already specifies 27 planned tools (JSON formatter, QR code, word counter, image converter, etc.). Demand figures are **not available**. Prioritised by fit with the local-processing promise, build cost and how naturally they link to existing tools:

| Tool | URL | Why | Complexity | Deps |
|---|---|---|---|---|
| Image Converter (PNG/JPG/WebP/AVIF) | /tools/image-converter | Completes the image cluster; old `format-converter` URL already redirects here | Low | Canvas API |
| EXIF Viewer & Stripper | /tools/exif-viewer | Strongest privacy story; `exifr` already installed | Low | exifr |
| QR Code Generator | /tools/qr-code | High general demand; `qrcode` installed | Low | qrcode |
| JSON Formatter | /tools/json-formatter | Unlocks the Developer category (3+ tools then make it indexable) | Low | none |
| Word Counter | /tools/word-counter | Unlocks the Text category | Low | none |
| PDF → PNG option | existing pdf-to-jpg | FAQ currently says "not available" | Low | none |

Build each so its category reaches ≥ 3 tools before it appears in the index. Do not mass-generate "X to Y" pages: each must be a working converter.

## 13. Off-page and authority (not executed)

No backlink data was available. Legitimate opportunities: open-source the processors (`src/lib/pdf/*`) and link back; publish a reproducible "which PDF tools upload your files" network-tab methodology; list in privacy-focused tool directories; write developer posts about the self-hosted pdf.js worker and the version-mismatch bug, which people search for. Avoid paid links and link exchanges.

## 14. International

The site is English-only (`<html lang="en">`), with no hreflang and no translated pages. Nothing to fix. Don't add machine-translated copies.

---

## 15. Measurement plan and GEO evaluation framework

**Access status:** Search Console (verified via the meta file in `/public`), GA4 (not installed), Bing Webmaster Tools, Ahrefs/Semrush, CrUX and Cloudflare were **not accessible** from this session. No baseline traffic or rankings are reported.

**Baseline to capture at deploy (week 0):** GSC impressions, clicks, CTR and indexed pages per URL; Bing WMT indexed pages; Vercel Analytics page views per tool. Tool starts and completions need a privacy-safe event (tool id + success/failure only — never file names, contents, passwords or URLs typed).

**GEO evaluation set (run monthly, record platform / date / exact query / cited URLs / brand mention / factual accuracy):**
- Branded: "What is OmniTool omanitool?", "Does OmniTool upload my files?"
- Unbranded: "merge pdf without uploading", "compress pdf in browser no upload", "remove password from pdf I know"
- Instructional: "how to split a pdf into single pages", "is cropping a pdf the same as redacting"
- Comparison: "smallpdf alternative that doesn't upload files"
- Tool-specific: "password protect pdf aes-256 free online"

Run the set on ChatGPT Search, Google AI Mode / AI Overviews, Perplexity, Copilot and Gemini. A single response proves nothing; track the trend over at least three runs.

---

## 16. Files and configuration changed

**New**
- `src/lib/tools/content.ts`: per-tool title, description, steps, FAQ (single source)
- `src/lib/tools/page.ts`: `toolPage(id)` → tool + metadata
- `src/lib/pdf/pdfjs.ts`: one pdf.js loader; `public/lib/pdfjs-dist/pdf.worker.min.js` (version-matched copy)
- `src/lib/pdf/protect.ts`, `unlock.ts`, `pageTools.ts` (crop/repair/compress), `split.ts`, `compare.ts`
- `src/lib/net/publicUrl.ts`: SSRF guards
- `src/app/llms.txt/route.ts`
- Tests: `src/lib/seo.test.ts`, `src/lib/pdf/pageTools.test.ts`, `src/lib/net/publicUrl.test.ts`; `vitest.config.ts` (`@/` alias)
- This report

**Rewritten:** 7 tool clients (Protect, Compress, Crop, Repair, Compare, Split, HTML → PDF); `api/media/scrape/route.ts`; `sitemap.ts`; `robots.ts`; all 29 `tools/*/page.tsx` (uniform 14-line template).

**Modified:** `seo.ts` (no default canonical, site/breadcrumb/app schemas); `ToolShell.tsx` (content-driven, breadcrumb JSON-LD, per-tool offline claim); `registry.ts` (accurate descriptions, `remoteAssets`, category index rule); category page (schemas, noindex rule); home (schema, accurate copy); layout (default metadata); blog index and post (canonicals, publisher); privacy policy (factual corrections); `globals.css` (legacy token aliases); 19 legacy clients (duplicate H1, container and sidebar removed; worker; WebP; unlock); `eslint.config.mjs` (ignore vendored `public/lib`).

**Deleted:** `scripts/downloader.py` (yt-dlp; only used by the injectable `exec`).

**No changes to:** DNS, Vercel settings, environment variables, paid services, URLs or redirects. **Nothing deployed.**

## 17. Test and build results

| Check | Before | After |
|---|---|---|
| `vitest run` | 66 passed | **125 passed** (59 new) |
| `tsc --noEmit` | clean | clean |
| `eslint` | 56 errors (+ vendored noise) | **27 errors**, all pre-existing in untouched legacy code (`any`, unescaped quotes); 0 in new code |
| `next build --webpack` | ✅ 47 routes | ✅ 48 routes, all tool pages static |
| `next build` (Turbopack) | ❌ locally: `next/font/google` resolution error on Windows | same; unrelated to these changes. Vercel (Linux) builds unverified from here |
| Browser functional tests (12 tools) | 4 of 5 sampled broken/mock | 12/12 pass, 0 errors, 0 third-party requests |
| Server-rendered HTML audit (40 URLs) | 2 bad canonicals, 25 pages without H2 content, 2 sitemap 404s | 0 bad canonicals*, 1 H1 everywhere, no duplicate titles |

\*Homepage canonical renders as `https://omanitool.vercel.app` (Next.js strips the root slash); that's the same URL.

## 18. Outstanding issues and owner decisions

1. **Deploy and re-verify.** Push to a preview, run Rich Results Test and URL Inspection, then resubmit the sitemap in Search Console.
2. **Contact email is dead:** `admin@omanitool.tech` — the domain does not resolve (NXDOMAIN). Someone could register it and receive your mail. Provide a working address.
3. **Custom domain** matching the brand (and fix "OmniTool" vs "omanitool"). A `*.vercel.app` host limits trust and brand recognition.
4. **AI training crawlers:** allow or opt out (robots.txt comment explains how).
5. **Legal copy:** Terms "governed by international laws … courts in that State" names no jurisdiction; Donate page says donations "support needy people around the world" — verify or remove. Privacy policy was factually corrected (Adobe and GA removed; local processing, CDNs and the media server fetch disclosed) — please review.
6. **Blog post** title ("10 Best", lists 4; "2024").
7. **Remaining legacy UIs** (16 clients) still use their own layouts and alert() dialogs; migrate to `FileWorkbench` for consistency, accessibility (focus, labelled inputs) and smaller bundles. 27 legacy lint errors go with them.
8. `/donate` renders no server-side H1 (client-only content). Low priority.
9. DNS-rebinding is mitigated only to the extent that the address check runs before each fetch. Fully closing it would need pinned-IP fetching; low risk for this route.

## 19. 30 / 60 / 90-day plan

**Days 0–30:** deploy this change set → GSC: inspect 5 key URLs, resubmit sitemap, watch Coverage for the two removed 404s → fix contact email → decide domain (if moving, 301 every URL and use the GSC change-of-address tool) → record GEO baseline (§15) → add privacy-safe tool success/failure events.

**Days 31–60:** migrate legacy tool UIs to `FileWorkbench` (biggest gains: Merge, Organize, Rotate, PDF → JPG bundle size) → ship Image Converter, EXIF Viewer and QR Code → write 3 citable explainers (§7) → collect first CrUX/Speed Insights field data and compare with §10.

**Days 61–90:** ship JSON Formatter and two more developer tools so Developer becomes indexable → publish the compression benchmark with method and data → outreach to privacy and developer communities with the open processors → rerun the GEO set and compare against baseline.

---

### Standards referenced
Google Search Essentials and spam policies (scaled content, doorway pages, misleading structured data); Google structured-data guidelines (markup must match visible content; FAQ rich-result restriction); sitemaps protocol; web.dev Core Web Vitals (field vs lab); OpenAI crawler documentation (OAI-SearchBot vs GPTBot vs ChatGPT-User); llmstxt.org (proposal, not a standard); WCAG 2.2 (labels, focus — partially addressed in rebuilt tools).
