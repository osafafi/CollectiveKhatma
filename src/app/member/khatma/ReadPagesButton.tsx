import BookmarkRoundedIcon from '@mui/icons-material/BookmarkRounded';
import { memberHash } from '@/app/routing/routes';
import { AppButton } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';

/**
 * Opens the assigned reader. Once the member has started on this device it
 * names the page they stopped on and opens there — a resume button — and
 * until then it reads `label`.
 */
export function ReadPagesButton({
  hero = false,
  seriesId,
  resumePage,
  label = strings.reader.readMyPages,
}: {
  hero?: boolean;
  seriesId: string;
  resumePage: number | undefined;
  label?: string;
}) {
  const resuming = resumePage !== undefined;
  return (
    <AppButton
      hero={hero}
      href={memberHash.khatmaRead(seriesId, resumePage)}
      startIcon={resuming ? <BookmarkRoundedIcon /> : undefined}
    >
      {resuming
        ? `${strings.reader.resumeFromPage} ${toWesternDigits(resumePage)}`
        : label}
    </AppButton>
  );
}
