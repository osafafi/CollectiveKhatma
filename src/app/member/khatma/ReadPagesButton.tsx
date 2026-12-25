import { memberHash } from '@/app/routing/routes';
import { AppIcon } from '@/components/icons';
import { AppButton } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';

/**
 * Opens the assigned reader. Once the member has started on this device it
 * names the page they stopped on and opens there — a resume button — and
 * until then it reads `label`. `pulse` sends two soft rings out of the button
 * when it appears: the one thing to do on the screen.
 */
export function ReadPagesButton({
  hero = false,
  pulse = false,
  seriesId,
  resumePage,
  label = strings.reader.readMyPages,
}: {
  hero?: boolean;
  pulse?: boolean;
  seriesId: string;
  resumePage: number | undefined;
  label?: string;
}) {
  const resuming = resumePage !== undefined;
  return (
    <AppButton
      hero={hero}
      href={memberHash.khatmaRead(seriesId, resumePage)}
      startIcon={
        resuming ? (
          <AppIcon name="bookmark" size={20} selected />
        ) : hero ? (
          <AppIcon name="mushaf" size={20} selected />
        ) : undefined
      }
      sx={
        pulse
          ? { animation: 'haloPulse 2.6s cubic-bezier(.2,.7,.3,1) 0.9s 2' }
          : undefined
      }
    >
      {resuming
        ? `${strings.reader.resumeFromPage} ${toWesternDigits(resumePage)}`
        : label}
    </AppButton>
  );
}
