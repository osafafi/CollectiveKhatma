# Screen index

Someone points at a screen and says "change this". Find the row, open the file. Paths are under `src/`
unless they start with `tests/` or `docs/`. Tests are in `tests/app/` unless a folder is given. For rules
and reasons, read the brick doc named in the last column (`docs/areas/<name>.md`).

To see a screen locally: `npm run emulators`, `npm run seed`, `npm run dev`, then open
`http://localhost:5173/` (member) or `http://localhost:5173/admin-nano.html` (admin). The seed never
touches the live database.

## Member app

Entry `app/entries/member.tsx`, routes in `app/member/MemberApp.tsx`, frame in `app/member/MemberShell.tsx`
(the four tabs are `MEMBER_TABS` there). Files below are in `app/member/`.

| Screen, as the member sees it      | Route                         | Page file                                                  | Parts                                                                                                                                                                                      | Tests                                                                      | Brick        |
| ---------------------------------- | ----------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | ------------ |
| Choose your name (first visit)     | any, before a name is chosen  | `MemberIdentityGate.tsx`                                   | `MemberIdentityBoundary.tsx`, `memberIdentityContext.ts`                                                                                                                                   | `member-identity`                                                          | `people`     |
| الختمات: the "today" home          | `#/khatmas`                   | `KhatmasListPage.tsx`                                      | `home/TodaySummary.tsx` (chips in the header), `home/TodayCards.tsx` (featured card and rows), `home/useMemberToday.ts` (what is waiting)                                                  | `member-integration`, `member-khatma-routes`                               | `member-app` |
| A khatma's page                    | `#/khatma/<id>`               | `KhatmaLandingPage.tsx`, `khatma/KhatmaLandingContent.tsx` | `SeriesLandingHero.tsx`, `khatma/MyRoundCard.tsx`, `MyPagesCard.tsx`, `AssignedPageTiles.tsx`, `RoundActions.tsx`, `ReadPagesButton.tsx`, `GroupProgressCard.tsx`, `HistoryCard.tsx`       | `member-khatma-routes`                                                     | `member-app` |
| A Wird's page                      | `#/khatma/<id>` (kind `wird`) | `wird/WirdLandingContent.tsx`                              | `wird/WirdFinishAction.tsx`                                                                                                                                                                | `member-khatma-routes`                                                     | `khatmas`    |
| Reading my pages                   | `#/khatma/<id>/read/<page>`   | `reader/AssignedReaderPage.tsx`, `wird/WirdReaderPage.tsx` | see "The reader" below                                                                                                                                                                     | `member-reader`                                                            | `quran-data` |
| المصحف: browsing the Quran         | `#/quran/<page>`              | `reader/BrowseReaderPage.tsx`                              | see "The reader" below                                                                                                                                                                     | `member-reader`                                                            | `quran-data` |
| "You finished" screen and the du'a | shown after finishing         | `KhatmaCompletionScreen.tsx`, `DuaDialog.tsx`              | `MemberCompletionInterrupt.tsx`, `useFinishWithDailyDua.ts`, `DailyDuaProvider.tsx`, `reader/KhatmaDuaButton.tsx`                                                                          | `member-completion`, `daily-dua-member`                                    | `member-app` |
| صفحتي: my page                     | `#/personal`                  | `PersonalPage.tsx`                                         | `PendingAssignmentsCard.tsx` (waiting pages), `PersonalReadingInsights.tsx` (ring and number tiles), `KhatmaShields.tsx` (medals), `MemberIdentitySummary.tsx` (account card)              | `member-personal-settings`                                                 | `member-app` |
| الإعدادات: settings                | `#/settings`                  | `SettingsPage.tsx` (the avatar card is in this file)       | `app/appearance/AppearanceSettingsCard.tsx`, `components/primitives/ReadingScaleControl.tsx`, `recitation/QariSettingsCard.tsx`, `install/InstallAppCard.tsx`, `MemberFeedbackSection.tsx` | `member-personal-settings`, `member-recitation-settings`, `member-install` | `member-app` |
| Green header on every screen       |                               | `MemberHero.tsx`                                           | `components/navigation/HeroHeader.tsx`                                                                                                                                                     | `tests/components/navigation`                                              | `shared-ui`  |
| "You are offline" strip            |                               | `OfflineBanner.tsx`                                        | `useOnlineStatus.ts`, `app/operations/finishQueue.ts`                                                                                                                                      | `member-offline`, `finish-queue`                                           | `member-app` |

### The reader

All three readers (assigned pages, Wird, browsing) are built from `app/member/reader/readerParts.tsx`.

| What                                                            | Where                                                                                                                                 | Tests                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| The page as one side of an open book, leaf edges                | `MushafPageFrame`, `PageLeaf`, `PeekLeaf`, `PageGutter` in `reader/readerParts.tsx`                                                   | `member-reader`                            |
| Swipe to turn: follow, flick, settle, thresholds                | `reader/usePageSwipe.ts` (constants at the top, `PAGE_GAP_PX` is the gap between two pages)                                           | `page-swipe`                               |
| Page-turn fold at the edge of the book: lean, steering, shading | `reader/pageFold.ts` (geometry, constants at the top), `drawFold` in `reader/usePageSwipe.ts`, `PageFold` in `reader/readerParts.tsx` | `page-fold`, `page-swipe`, `member-reader` |
| Top bar (page, surah, juz pickers), bottom arrows               | `StickyChrome`, `ReaderNav` in `reader/readerParts.tsx`; page order in `reader/readerPaging.ts`                                       | `member-reader`                            |
| Verse text, verse markers, surah banners                        | `QuranPageContent` in `reader/readerParts.tsx`; loading in `reader/useQuranPage.ts`                                                   | `member-reader`                            |
| Press and hold a verse: sheet and tafsir                        | `reader/insight/` (`useAyahLongPress.ts`, `AyahSheet.tsx`, `TafsirPanel.tsx`)                                                         | `ayah-long-press`                          |
| Recitation: play button, dock, qari choice                      | `recitation/` (engine, playlist, hooks), `components/recitation/` (dock, picker, dialog)                                              | `member-recitation`, `recitation-*`        |
| Paper colours, spine shade, edge lines                          | `page*` tokens in `theme/tokens.ts`                                                                                                   | `tests/theme`                              |

## Admin app

Entry `app/entries/admin.tsx` (`admin-nano.html`), routes in `app/admin/AdminApp.tsx`, frame in
`app/admin/AdminShell.tsx` (`ADMIN_TABS`; the feedback inbox button in the header is
`AdminFeedbackInbox.tsx`). Files below are in `app/admin/`.

| Screen, as the admin sees it | Route                          | Page file                                          | Parts                                                                                                                                                                                                                       | Tests                                                      | Brick          |
| ---------------------------- | ------------------------------ | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------- |
| الرئيسية: dashboard          | `#/home`                       | `pages/HomePage.tsx`                               | `home/WaitingList.tsx` (who has not read, reminder buttons), `home/reminder.ts` (reminder text), `distribution/SeriesControls.tsx` (next round button)                                                                      | `admin-home`, `admin-reminder`                             | `admin-app`    |
| Next round planner (dialog)  | opened from a series           | `distribution/DistributionPlannerDialog.tsx`       | rules in `domain/distribution.ts`, `domain/distributionDraft.ts`                                                                                                                                                            | `admin-home`, `admin-khatma`, `tests/domain/distribution*` | `distribution` |
| الأعضاء: members             | `#/roster`                     | `pages/RosterPage.tsx` (rows, grade, rename, add)  | `MemberName.tsx` (struck-through paused name), `domain/memberOrder.ts` (paused last), `domain/personAppearance.ts` (avatar, name without emoji)                                                                             | `admin-roster`                                             | `people`       |
| الختمات: list                | `#/khatmas`                    | `pages/KhatmasPage.tsx`, `khatmas/KhatmasList.tsx` |                                                                                                                                                                                                                             | `admin-khatmas`                                            | `khatmas`      |
| New khatma or Wird (dialog)  | button on the list             | `khatmas/CreateKhatmaForm.tsx`                     | `khatmas/CreateKhatmaFields.tsx` (fields and member list), `CreateKhatmaCapacityRow.tsx`, `createKhatmaDraft.ts`, `CreateKhatmaPrefill.tsx`, `SeriesImagePicker.tsx`, `wird/WirdContentFields.tsx`                          | `admin-khatmas`, `admin-draft-stability`                   | `khatmas`      |
| A khatma's details           | `#/khatmas/<id>`               | `pages/KhatmaPage.tsx`                             | `khatma/KhatmaHeaderCard.tsx` (ring), `KhatmaControls.tsx`, `KhatmaMembersCard.tsx`, `AddKhatmaMemberForm.tsx`, `KhatmaCapacityEditor.tsx`, `KhatmaMetadataEditor.tsx`, `KhatmaHistoryCard.tsx`, `KhatmaReadingLogCard.tsx` | `admin-khatma`                                             | `khatmas`      |
| A Wird's details             | `#/khatmas/<id>` (kind `wird`) | `wird/WirdAdminDetail.tsx`                         | `wird/WirdContentFields.tsx`, `wird/wirdContentDraft.ts`                                                                                                                                                                    | `wird-content-draft`, `admin-khatma`                       | `khatmas`      |
| الإعدادات: settings          | `#/settings`                   | `pages/SettingsPage.tsx`                           | `app/appearance/AppearanceSettingsCard.tsx`, `components/primitives/ReadingScaleControl.tsx`, `DailyDuasEditor.tsx`                                                                                                         | `admin-settings`, `daily-duas-editor`                      | `admin-app`    |
| Members' feedback (inbox)    | header button                  | `AdminFeedbackInbox.tsx`                           |                                                                                                                                                                                                                             | `admin-feedback`                                           | `admin-app`    |

## Look and feel, shared by both apps

| What someone says                                | Where                                                                                                                             | Tests                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Colours, shadows, radii, spacing, light and dark | `theme/tokens.ts` (values), `theme/muiTheme.ts` (how MUI uses them), `theme/globalStyles.ts`                                      | `tests/theme` (contrast is tested) |
| An icon looks wrong, or a new one is needed      | `components/icons/glyphs/` (drawings), `components/icons/AppIcon.tsx`; the tile around it is `components/primitives/CardIcon.tsx` | `tests/components/app-icon`        |
| Cards, their titles and icon tiles, the ribbon   | `components/primitives/SurfaceCard.tsx`, `CollapsibleCard.tsx`, `BookmarkRibbon.tsx`                                              | `tests/components/primitives`      |
| Buttons, text fields, steppers, chips            | `components/primitives/AppButton.tsx`, `Fields.tsx`, `NumberStepper.tsx`, `StatusDisplay.tsx`                                     | `tests/components/primitives`      |
| The progress ring and its percentage             | `components/charts/DonutChart.tsx`                                                                                                | `tests/components/charts`          |
| Progress bars, the 604-page grid                 | `components/primitives/ProgressView.tsx`, `components/charts/SegmentBar.tsx`, `QuranPageGrid.tsx`                                 | `tests/components/charts`          |
| Bottom navigation dock, header shape             | `components/navigation/AppNav.tsx`, `NavIcon.tsx`, `HeroHeader.tsx`, `AppShell.tsx`                                               | `tests/components/navigation`      |
| Entry animations, count-up numbers               | `components/primitives/motion.ts`, `appearSx.ts`, `CountUp.tsx`                                                                   | `tests/components/motion`          |
| Loading, empty and error states                  | `components/feedback/`                                                                                                            | `tests/components/feedback`        |
| Any Arabic wording                               | `content/strings.ar.ts`                                                                                                           | `tests/content`                    |
| Khatma pictures                                  | `components/primitives/KhatmaSeriesArtwork.tsx`, `scripts/khatma-image-catalog.ts`, `public/`                                     |                                    |

## Behind the screens

| What                                       | Where                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| Rules with no UI (rounds, streaks, grades) | `domain/` (pure, tested in `tests/domain/`)                                  |
| Reading and writing Firestore              | `data/` (tested in `tests/data/`), rules in `firestore.rules`                |
| Live data for the screens                  | `app/store/` (slices, selectors, subscriptions)                              |
| The only door the UI writes through        | `app/operations/` (`useWriteOperation`, `useFinishRound`, the offline queue) |
| Routes and links                           | `app/routing/routes.ts`, `RouteLink.tsx`                                     |
| Local demo data                            | `scripts/seed-emulator.ts`                                                   |
