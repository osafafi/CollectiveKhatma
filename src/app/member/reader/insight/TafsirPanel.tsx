import { useEffect, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import {
  getTafsirPage,
  splitWordMeanings,
  TAFSIR_EDITIONS,
} from '@/content/quran/tafsir';
import { strings } from '@/content/strings.ar';

const tafsir = TAFSIR_EDITIONS.find((edition) => edition.kind === 'tafsir')!;
const words = TAFSIR_EDITIONS.find((edition) => edition.kind === 'words')!;

export function TafsirPanel({ page, ayahKey }: { page: number; ayahKey: string }) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ text: string; meanings: string } | 'error'>();
  useEffect(() => {
    let active = true;
    Promise.all([getTafsirPage(tafsir.id, page), getTafsirPage(words.id, page)])
      .then(([explanations, glosses]) => {
        const text = explanations[ayahKey];
        const meanings = glosses[ayahKey];
        if (active)
          setResult(text && meanings !== undefined ? { text, meanings } : 'error');
      })
      .catch(() => {
        if (active) setResult('error');
      });
    return () => {
      active = false;
    };
  }, [page, ayahKey, attempt]);

  if (!result)
    return (
      <Typography role="status" color="text.secondary">
        {strings.common.loading}
      </Typography>
    );
  if (result === 'error')
    return (
      <Stack sx={{ alignItems: 'center' }}>
        <Typography role="status">{strings.ayahInsight.unavailable}</Typography>
        <Button
          onClick={(event) => {
            // Retry disappears while loading. Keep keyboard focus inside the dialog.
            event.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus();
            setResult(undefined);
            retry(attempt + 1);
          }}
        >
          {strings.feedback.retry}
        </Button>
      </Stack>
    );

  const entries = splitWordMeanings(result.meanings);
  return (
    <Stack spacing={2}>
      <Typography component="h3" variant="h3" color="primary">
        {tafsir.title}
      </Typography>
      <Typography
        sx={{
          whiteSpace: 'pre-wrap',
          lineHeight: 2,
          fontSize: 'calc(1.1rem * var(--reading-scale))',
        }}
      >
        {result.text}
      </Typography>
      {entries.length > 0 && (
        <>
          <Typography component="h3" variant="h3" color="primary">
            {strings.ayahInsight.words}
          </Typography>
          <Box>
            {entries.map(({ word, meaning }, i) => (
              <Typography
                key={i}
                sx={{
                  py: 2,
                  borderBottom: 1,
                  borderColor: 'divider',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.9,
                }}
              >
                {word && (
                  <>
                    <strong>{word}</strong>
                    {': '}
                  </>
                )}
                {meaning}
              </Typography>
            ))}
          </Box>
        </>
      )}
      {[tafsir, words].map((edition) => (
        <Typography key={edition.id} variant="caption" color="text.secondary">
          {edition.title} · {strings.ayahInsight.version} <bdi>{edition.version}</bdi> ·{' '}
          {edition.credit}
        </Typography>
      ))}
    </Stack>
  );
}
