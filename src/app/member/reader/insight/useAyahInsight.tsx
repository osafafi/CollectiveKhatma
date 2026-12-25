import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { IconButton, Stack, Typography } from '@mui/material';
import { useAyahInsightHint } from '@/app/persistence';
import { strings } from '@/content/strings.ar';
import { prefetchTafsir } from '../../install/mushafPrefetch';
import type { LoadedQuranPage } from '../useQuranPage';
import { AyahSheet } from './AyahSheet';

export function useAyahInsight(loaded: LoadedQuranPage, pages?: readonly number[]) {
  const hint = useAyahInsightHint();
  const [selection, setSelection] = useState<{ page: number; key: string }>();
  useEffect(() => {
    if (pages) return prefetchTafsir(pages);
  }, [pages]);

  if (selection && selection.page !== loaded.page) setSelection(undefined);
  const selectedKey = selection?.key;
  function select(key: string) {
    setSelection({ page: loaded.page, key });
    if (hint.visible) hint.dismiss();
  }
  return {
    pageProps: { selectedKey, onAyahLongPress: select },
    hint: hint.visible && loaded.status === 'ready' && (
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          my: 2,
          // Clear of the play button, which hangs under every reader's header.
          marginInlineEnd: '60px',
          color: 'text.secondary',
        }}
      >
        <Typography variant="body2">{strings.ayahInsight.hint}</Typography>
        <IconButton aria-label={strings.ayahInsight.dismiss} onClick={hint.dismiss}>
          <AppIcon name="close" size={20} />
        </IconButton>
      </Stack>
    ),
    sheet: loaded.status === 'ready' && selectedKey && (
      <AyahSheet
        loaded={loaded}
        selectedKey={selectedKey}
        select={select}
        close={() => setSelection(undefined)}
      />
    ),
  };
}
