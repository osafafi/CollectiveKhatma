import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fade,
  IconButton,
  Tab,
  Tabs,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useSnackbar } from '@/app/providers/useSnackbar';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import type { Ayah } from '@/content/quran/types';
import type { LoadedQuranPage } from '../useQuranPage';
import { TafsirPanel } from './TafsirPanel';

const labels = strings.ayahInsight;
const tabs = [{ label: labels.tafsir, Panel: TafsirPanel }];
const keyOf = (ayah: Ayah) => `${ayah.surah}:${ayah.ayah}`;

interface Props {
  loaded: Extract<LoadedQuranPage, { status: 'ready' }>;
  selectedKey: string;
  select(key: string): void;
  close(): void;
}

/** Lines of the quoted ayah shown before it folds. */
const QUOTE_LINES = 4;
const QUOTE_LINE_HEIGHT = 2.2;

/**
 * The held ayah, quoted on a mushaf-toned card above its tafsir. A long ayah
 * folds to a few lines behind a fade, so the tafsir stays in view; the text
 * itself is never cut or marked, only clipped.
 */
function AyahQuote({ text }: { text: string }) {
  const theme = useTheme();
  const ref = useRef<HTMLParagraphElement>(null);
  const [long, setLong] = useState(false);
  const [folded, setFolded] = useState(true);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element) setLong(element.scrollHeight > element.clientHeight + 1);
  }, []);
  const clipped = long && folded;

  return (
    <Box
      sx={{
        mb: 3,
        px: 3,
        py: 2,
        bgcolor: theme.custom.readerBg,
        borderRadius: `${theme.custom.radii.cardSm}px`,
        textAlign: 'center',
      }}
    >
      <Box
        ref={ref}
        component="p"
        sx={{
          m: 0,
          fontFamily: 'var(--font-quran)',
          fontSize: 'calc(1.3rem * var(--reading-scale))',
          lineHeight: QUOTE_LINE_HEIGHT,
          textAlign: 'justify',
          textAlignLast: 'center',
          overflow: 'hidden',
          maxHeight: folded ? `${QUOTE_LINES * QUOTE_LINE_HEIGHT}em` : 'none',
          maskImage: clipped ? 'linear-gradient(#000 55%, transparent)' : 'none',
        }}
      >
        {text}
      </Box>
      {long && (
        <Button
          size="small"
          aria-expanded={!folded}
          onClick={() => setFolded(!folded)}
          sx={{ minHeight: 36 }}
        >
          {folded ? labels.showAyah : labels.foldAyah}
        </Button>
      )}
    </Box>
  );
}

export function AyahSheet({ loaded, selectedKey, select, close }: Props) {
  const id = useId();
  const theme = useTheme();
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { enqueueSnackbar } = useSnackbar();
  const [tab, setTab] = useState(0);
  const { Panel } = tabs[tab]!;
  const { ayat } = loaded.data;
  const index = ayat.findIndex((item) => keyOf(item) === selectedKey);
  const ayah = ayat[index]!;
  const reference = strings.recitation.verseLabel
    .replace(
      '{surah}',
      loaded.surahsById.get(ayah.surah)?.name ?? toWesternDigits(ayah.surah),
    )
    .replace('{ayah}', toWesternDigits(ayah.ayah));

  // Let supported browsers route system Back here without adding a hash entry.
  const onSystemClose = useEffectEvent(close);
  useEffect(() => {
    const Watcher = (
      window as Window & { CloseWatcher?: new () => EventTarget & { destroy(): void } }
    ).CloseWatcher;
    if (!Watcher) return;
    const watcher = new Watcher();
    watcher.addEventListener('close', () => onSystemClose());
    return () => watcher.destroy();
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${ayah.text}\n${reference}`);
      enqueueSnackbar(labels.copied, { severity: 'success', duration: 2000 });
    } catch {
      enqueueSnackbar(labels.copyFailed, { severity: 'error' });
    }
  }

  return (
    <Dialog
      open
      onClose={close}
      aria-labelledby={id}
      fullWidth
      maxWidth="sm"
      slots={{ transition: Fade }}
      transitionDuration={reduced ? 0 : parseFloat(theme.custom.motion.fast) * 1000}
      slotProps={{
        container: { sx: { alignItems: { xs: 'flex-end', sm: 'center' } } },
        paper: {
          sx: {
            maxHeight: '85dvh',
            overflow: 'hidden',
            [theme.breakpoints.down('sm')]: {
              m: 0,
              width: '100%',
              maxWidth: '100%',
              borderRadius: `${theme.custom.radii.card}px ${theme.custom.radii.card}px 0 0`,
            },
          },
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: { sm: 'none' },
          width: 40,
          height: 4,
          flexShrink: 0,
          bgcolor: 'divider',
          mx: 'auto',
          mt: 2,
          borderRadius: `${theme.custom.radii.pill}px`,
        }}
      />
      <DialogTitle
        id={id}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 4,
          py: 1,
        }}
      >
        <span aria-live="polite">{reference}</span>
        <IconButton aria-label={labels.close} onClick={close}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <Tabs
        value={tab}
        onChange={(_, value: number) => setTab(value)}
        aria-labelledby={id}
        sx={{ px: 2, flexShrink: 0 }}
      >
        {tabs.map(({ label }, i) => (
          <Tab
            key={label}
            label={label}
            id={`${id}-tab-${i}`}
            aria-controls={`${id}-panel-${i}`}
          />
        ))}
      </Tabs>
      <DialogContent
        dividers
        key={selectedKey}
        role="tabpanel"
        tabIndex={0}
        id={`${id}-panel-${tab}`}
        aria-labelledby={`${id}-tab-${tab}`}
        sx={{ px: 4, py: 3, overscrollBehavior: 'contain', overflowWrap: 'anywhere' }}
      >
        <AyahQuote text={ayah.text} />
        <Panel page={loaded.page} ayahKey={selectedKey} />
      </DialogContent>
      <DialogActions
        disableSpacing
        sx={{
          justifyContent: 'space-between',
          px: 2,
          pb: 'max(8px, env(safe-area-inset-bottom))',
          '& button': { minHeight: 44, px: 1 },
        }}
      >
        <Button disabled={index === 0} onClick={() => select(keyOf(ayat[index - 1]!))}>
          {labels.previous}
        </Button>
        <Button variant="outlined" onClick={copy}>
          {labels.copy}
        </Button>
        <Button
          disabled={index === ayat.length - 1}
          onClick={() => select(keyOf(ayat[index + 1]!))}
        >
          {labels.next}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
