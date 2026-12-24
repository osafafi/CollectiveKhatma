import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fade,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { AppButton } from '@/components/primitives';
import { strings } from '@/content/strings.ar';

/**
 * The one look every du'a popup shares: gradient title, the text in the Quran
 * face, a single `تم` button, and a fade that respects reduced motion. `id`
 * prefixes the title and text ids, so two du'a dialogs never share one.
 */
export function DuaDialog({
  id,
  open,
  title,
  text,
  onClose,
}: {
  id: string;
  open: boolean;
  title: string;
  text: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const duration = reducedMotion ? 0 : parseFloat(theme.custom.motion.fast) * 1000;

  return (
    <Dialog
      open={open}
      fullWidth
      maxWidth="sm"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      slots={{ transition: Fade }}
      transitionDuration={duration}
      onClose={onClose}
    >
      <DialogTitle
        id={`${id}-title`}
        sx={{
          background: theme.custom.heroGrad,
          color: theme.custom.heroInk,
          textAlign: 'center',
          py: 3,
        }}
      >
        {title}
      </DialogTitle>
      <DialogContent sx={{ '&&': { pt: 3 } }}>
        <Box
          id={`${id}-text`}
          component="p"
          className="quran-text"
          sx={{
            m: 0,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            textAlign: 'center',
          }}
        >
          {text}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <AppButton fullWidth autoFocus onClick={onClose}>
          {strings.common.done}
        </AppButton>
      </DialogActions>
    </Dialog>
  );
}
