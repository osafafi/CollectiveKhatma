import { Button, type ButtonProps } from '@mui/material';
import { mergeSx } from './mergeSx';

export interface AppButtonProps extends ButtonProps {
  /** Full-width, 56px minimum-height action used for senior-facing hero CTAs. */
  hero?: boolean;
  /** Filled gold achievement action. */
  gold?: boolean;
  /** Blue action with a gold border for finishing assigned pages or a Wird. */
  roundFinish?: boolean;
  /** Underlined low-emphasis treatment used by legacy link-style actions. */
  quiet?: boolean;
}

/**
 * Shared action primitive covering compact, outlined, quiet, destructive, link,
 * and full-width hero buttons. Standard MUI `variant`/`color` props express the
 * semantic treatment; the app theme supplies parity styling in one place.
 */
export function AppButton({
  hero = false,
  gold = false,
  roundFinish = false,
  quiet = false,
  variant = 'contained',
  color = 'primary',
  fullWidth,
  size,
  type,
  href,
  sx,
  ...props
}: AppButtonProps) {
  return (
    <Button
      {...props}
      href={href}
      type={type ?? (href ? undefined : 'button')}
      variant={variant}
      color={color}
      fullWidth={hero || fullWidth}
      size={hero ? 'large' : size}
      sx={mergeSx(
        ({ custom, palette }) => ({
          ...(roundFinish
            ? {
                background: custom.roundFinishGrad,
                color: custom.heroInk,
                border: '2px solid',
                borderColor: custom.gold,
                '&:hover': { background: custom.roundFinishGrad },
                '&.Mui-disabled': {
                  background: custom.roundFinishGrad,
                  color: custom.heroInk,
                  boxShadow: 'none',
                },
              }
            : undefined),
          ...(gold
            ? {
                background: custom.goldBtnGrad,
                color: palette.secondary.contrastText,
                boxShadow: custom.goldBtnShadow,
                '&:hover': {
                  background: custom.goldBtnGrad,
                  boxShadow: custom.goldBtnShadow,
                },
                '&:active': { boxShadow: 'none' },
                '&.Mui-disabled': {
                  color: palette.secondary.contrastText,
                  background: custom.goldBtnGrad,
                  boxShadow: 'none',
                },
              }
            : {}),
          ...(quiet ? { textDecoration: 'underline' } : undefined),
          ...(color === 'inherit' ? { color: 'text.secondary' } : undefined),
        }),
        sx,
      )}
    />
  );
}
