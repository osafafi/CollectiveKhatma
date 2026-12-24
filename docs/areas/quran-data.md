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
  cache-first runtime cache and the app sweeps every page into it in the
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
  inside the ayah span.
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
- Both mushaf readers label the first entry in the page's ordered `surahIds` with
  a name-and-number tab attached to the reader header; when a page contains two
  surahs, the later one is still introduced by its normal in-page surah band.
- The free-browse reader's surah and juz selects reflect the displayed page and
  update automatically during previous/next navigation.
- Assigned Quran text is preceded by a compact header with centered member
  identity, a left artwork-and-series stack, and a height-matched page-total tile
  at the right; the free-browse reader keeps its jump header.

Update this doc when dataset shape, loader, symbols, reader rendering, or scope mapping changes.
