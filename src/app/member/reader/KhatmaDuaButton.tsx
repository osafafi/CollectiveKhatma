import { useState } from 'react';
import { Box, IconButton } from '@mui/material';
import { selectContent, useAppSelector } from '@/app/store';
import { DEFAULT_DU3A_TEXT, strings } from '@/content/strings.ar';
import { DuaDialog } from '../DuaDialog';

/** The raised open hands every phone already draws for du'a. */
const DUA_GLYPH = '🤲';

/**
 * The reader bar's du'a button: opens the du'a of khatm al-Quran the admin
 * keeps in Settings, for members who read it after every round. Reading it
 * here acknowledges nothing; the designated reciter's end-of-khatma screen is
 * separate (`MemberCompletionInterrupt`).
 */
export function KhatmaDuaButton() {
  const [open, setOpen] = useState(false);
  const content = useAppSelector(selectContent);

  return (
    <>
      <IconButton
        aria-label={strings.member.du3aHeading}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        sx={(theme) => ({
          flex: 'none',
          width: 44,
          height: 44,
          color: 'inherit',
          bgcolor: theme.custom.heroPill,
          border: `1px solid ${theme.custom.heroPillBorder}`,
          transition: `transform ${theme.custom.motion.fast} ${theme.custom.motion.easing}`,
          '&:hover': { bgcolor: theme.custom.heroPill },
          '&:active': { transform: 'scale(0.94)' },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        })}
      >
        <Box
          component="span"
          aria-hidden="true"
          sx={{ fontSize: '1.5rem', lineHeight: 1 }}
        >
          {DUA_GLYPH}
        </Box>
      </IconButton>
      <DuaDialog
        id="khatma-dua"
        open={open}
        title={strings.member.du3aHeading}
        text={content?.du3aText ?? DEFAULT_DU3A_TEXT}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
