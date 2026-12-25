import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { mergeSx } from '@/components/primitives/mergeSx';

/**
 * A du'a as the member reads it, wherever it appears: the Quran face at the
 * reading size chosen in Settings (`.quran-text` follows `--reading-scale`),
 * centred, keeping the line breaks the admin typed. A plain block on purpose:
 * MUI's `Typography` would set its own font and size over the reading ones.
 */
export function DuaText({
  id,
  children,
  sx,
}: {
  id?: string;
  children: string | undefined;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      id={id}
      component="p"
      className="quran-text"
      data-dua-text=""
      sx={mergeSx(
        { m: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', textAlign: 'center' },
        sx,
      )}
    >
      {children}
    </Box>
  );
}
