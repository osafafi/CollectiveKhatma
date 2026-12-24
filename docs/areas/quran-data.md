# Quran data brick

Owns: 604 mushaf pages, surah metadata, loader, symbols, reader rendering, scope maps.

Start files:

- Assets: `public/quran/`
- Load/render helpers: `src/content/quran/`
- Reader: `src/app/member/reader/`
- Admin scope maps: `src/app/admin/useSurahs.ts`, `useQuranScopeMaps.ts`
- Generator: `scripts/build-quran-data.ts`

Tests: `member-reader`, `domain/assignment`, Quran grid model and chart tests.

Hard rules:

- Assignment unit is mushaf page 1..604.
- App reads committed data. No runtime Quran text API.
- Recitation audio is the one runtime dependency: per-ayah MP3s stream from
  `https://everyayah.com/data/{folder}/{SSS}{AAA}.mp3`, falling back to
  `https://mirrors.quranicaudio.com/everyayah/` (same names; not every folder).
  `src/content/quran/recitation.ts` owns the hardcoded 17-voice catalog under
  stable short ids (`qari` in code: "reciter" already names the du'a al-khatma
  reader) and builds both URLs. Ayah-1 files never include the basmala; `001001`
  is the basmala.
- Readers load their page with `src/app/member/reader/useQuranPage.ts` and
  hand the result to `QuranPageContent`, which composes blocks in render. The
  recitation playlist (`src/app/member/recitation/recitationPlaylist.ts`) is
  built from the same `QuranPage` data: a basmala item precedes ayah 1 wherever
  `Surah.bismillahPre` is true (so never for 1 or 9), and later pages load one
  at a time as playback reaches them.
- The dataset is offline-first. The service worker holds `public/quran/` in a
  cache-first runtime cache and the app sweeps every mushaf page into it in the
  background, so a reader that has been opened once survives a lost
  connection. `src/content/quran/loader.ts` owns the URLs both paths use; the
  sweep fetches them raw so the loader's in-memory `Map` stays a per-session
  read cache instead of 604 parsed pages.
- Generator rewrites the dataset and needs network. Do not run casually.
- Keep text attribution and bundled Quran font license.
- `src/content/quran/sajda.ts` maps the 15 exact sajda phrases to their own
  surah/ayah locations, independently of the existing sajda icons/flags. Both
  readers overline only these phrases, preserving the bundled text and symbols;
  no dataset regeneration is needed. The full-dataset sajda test guards the map.
- Sajda overline fixes ship in the versioned app shell, not the cached page JSON.
  Automatic service-worker shell updates deliver rendering changes while keeping
  the existing `quran-mushaf-v1` offline dataset intact.
- Each ayah renders as one `<span class="ayah" data-ayah="S:A">` holding its
  text and medallion (text content unchanged), and each bismillah line's text
  as `<span class="ayah" data-basmala="S">`. These are the recitation's
  highlight (`is-reciting`) and tap-to-start targets; the sajda overline sits
  inside the ayah span. Only `data-ayah` spans accept a long press. The open
  sheet marks its verse with `is-selected` (emerald wash and inset line), which
  can coexist with the gold recitation glow.
- Reader page, juz, surah, progress, and ayah-marker numbers use Western digits
  (`0–9`).
- Both mushaf readers place previous on the right and next on the left, with
  matching primary styles while enabled and muted styling only at a boundary.
- Assigned-reader navigation stacks chunk progress above the mushaf page number
  and uses the sticky bar's high-contrast text color.
- `MushafPageFrame` (`readerParts.tsx`) wraps the page body in every reader and
  draws the book edge from page parity (`mushafSide`, `pageEdgeLines` in
  `readerPaging.ts`). It sets sides with logical properties and gradients with
  angles, because the RTL stylis pass flips neither; `left`/`right` or
  `to left` there would put the stack on the wrong side. Its colors are the
  `pageEdgePaper`, `pageEdgeLine`, and `pageSpineShade` tokens.
- Every reader heads the page with the first entry in its ordered `surahIds` and
  the page's `juz` (`PageRunningHead`), and ends it with the page number
  (`PageFolio`). The heading's accessible name keeps the surah number
  (`سورة البقرة 2`); the visible label is the name alone. When a page contains
  two surahs, the later one is still introduced by its normal in-page surah
  band.
- While a page body loads, the reader shows `MushafPageSkeleton` (placeholder
  lines at the reading scale). It stays invisible for its first 0.2s, so a page
  the service worker already holds never flashes it.
- `MushafPageFrame` also owns the page turn: `usePageSwipe` moves its
  `[data-page-content]` child with the finger, and a new page mounts with
  `data-page-turn` (`next`/`prev`) to play `pageFromNext`/`pageFromPrev`. Those
  keyframes are written with the offsets mirrored, because the RTL stylis pass
  flips `translateX` inside keyframes; inline styles set from script are not
  flipped. The frame takes `position` (the index in a chunk) to tell which way
  a turn went when page numbers alone cannot.
- The free-browse reader's surah and juz selects reflect the displayed page and
  update automatically during previous/next navigation.
- Assigned Quran text is preceded by a compact header with centered member
  identity, a left artwork-and-series stack, and a height-matched page-total tile
  at the right; the free-browse reader keeps its jump header.

## Tafsir and word meanings

`src/content/quran/tafsir.ts` ships the catalog in the app shell. Each id is a
QuranEnc API key. Digital publisher and source: موسوعة القرآن الكريم
([QuranEnc.com](https://quranenc.com/ar/home/api)). Versions come from the
edition pages, fetched 2026-12-24:

- [التفسير الميسر](https://quranenc.com/ar/browse/arabic_moyassar/1) v1.0.1,
  issued by مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة (`tafsir`).
- [السراج في بيان غريب القرآن](https://quranenc.com/ar/browse/arabic_seraj/1)
  v1.0.1 (`words`).

`npm run build:tafsir` runs `scripts/build-tafsir-data.ts`. It fetches
`https://quranenc.com/api/v1/translation/sura/{id}/{surah}` sequentially and uses
the committed mushaf pages for boundaries and key order. Each edition has
`public/quran/tafsir/{folder}/001.json` through `604.json`, compact objects
mapping `"surah:ayah"` to the exact `translation` string, including empty strings
for ayat without glosses. Only `splitWordMeanings` splits lines at their first
colon for display. Unexpected input stays intact in one entry with an empty word.

`tafsirPageUrl(id, page)` includes the deployed base. `getTafsirPage(id, page)`
shares pending and successful loads per session and allows retries after failure.
Pages enter the worker cache on demand or through idle prefetch for the
assigned and Quran Wird page lists, outside the mushaf sweep. Before refreshing,
check the publisher’s version and credit, update the catalog and fetch date, and
use a fresh folder for any byte change (including layout-only revisions). The
generator refuses to overwrite different content at an existing URL. Keep the
source text intact and include the title, credit and version when republishing.

Update this doc when dataset shape, loader, symbols, reader rendering, or scope mapping changes.
