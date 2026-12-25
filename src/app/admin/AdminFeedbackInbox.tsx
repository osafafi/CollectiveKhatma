import { useId, useState } from 'react';
import { IconButton, Box, Dialog, Stack, Typography } from '@mui/material';
import { useWriteOperation } from '@/app/operations';
import { useConfirmation } from '@/app/providers/useConfirmation';
import { useSnackbar } from '@/app/providers/useSnackbar';
import { useAppSelector } from '@/app/store';
import {
  selectFeedback,
  selectFeedbackListener,
  selectUnreadFeedbackCount,
} from '@/app/store/feedbackSelectors';
import { useFeedbackSubscription } from '@/app/store/useFeedbackSubscription';
import { AppIcon } from '@/components/icons';
import { AppButton, StatusChip, NestedSurface } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import type { MemberFeedback } from '@/domain/types';

/** Edit this value to change how much viewport height the top drawer occupies. */
export const ADMIN_FEEDBACK_DRAWER_HEIGHT_PERCENT = 70;

/** Persistent admin feedback notification, badge, and top-opening inbox drawer. */
export function AdminFeedbackInbox() {
  useFeedbackSubscription();
  const [open, setOpen] = useState(false);
  const [drawerOrigin, setDrawerOrigin] = useState({ y: 0 });
  const drawerTitleId = useId();
  const unreadCount = useAppSelector(selectUnreadFeedbackCount);
  const feedback = useAppSelector(selectFeedback);
  const listener = useAppSelector(selectFeedbackListener);
  const notificationLabel = `${strings.admin.feedbackNotifications}: ${toWesternDigits(
    unreadCount,
  )} ${strings.admin.unreadFeedback}`;

  return (
    <>
      <Box
        component="button"
        type="button"
        aria-label={notificationLabel}
        onClick={(event) => {
          const iconBounds = event.currentTarget.getBoundingClientRect();
          setDrawerOrigin({
            y: iconBounds.top + iconBounds.height / 2,
          });
          setOpen(true);
        }}
        sx={(theme) => ({
          // The hero's frosted pill button (mock 5a); rendered inside the
          // shell hero's action slot.
          display: 'grid',
          width: 44,
          height: 44,
          p: 0,
          placeItems: 'center',
          borderRadius: `${theme.custom.radii.button}px`,
          border: `1px solid ${theme.custom.heroPillBorder}`,
          bgcolor: theme.custom.heroPill,
          color: theme.custom.heroInk,
          cursor: 'pointer',
          '&:hover': { bgcolor: theme.custom.heroPillBorder },
        })}
      >
        <Box
          component="span"
          sx={{ position: 'relative', display: 'inline-flex', lineHeight: 0 }}
        >
          <AppIcon name="bell" />
          {unreadCount > 0 ? (
            <Box
              component="span"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                insetBlockStart: -7,
                insetInlineEnd: -9,
                display: 'grid',
                minWidth: 18,
                height: 18,
                px: 0.5,
                placeItems: 'center',
                borderRadius: 9,
                bgcolor: 'error.main',
                color: 'error.contrastText',
                fontSize: '0.6875rem',
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {toWesternDigits(unreadCount)}
            </Box>
          ) : null}
        </Box>
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth={false}
        aria-labelledby={drawerTitleId}
        sx={(theme) => ({
          '& .MuiDialog-container': {
            position: 'relative',
            alignItems: 'flex-start',
          },
          '& .MuiDialog-paper': {
            position: 'absolute',
            insetBlockStart: `${drawerOrigin.y}px`,
            insetInlineStart: 12,
            insetInlineEnd: 12,
            width: 'auto',
            maxWidth: 'none',
            height: `${ADMIN_FEEDBACK_DRAWER_HEIGHT_PERCENT}vh`,
            maxHeight: `${ADMIN_FEEDBACK_DRAWER_HEIGHT_PERCENT}vh`,
            m: 0,
            borderRadius: `${theme.custom.radii.card}px`,
            transformOrigin: '0 0',
            animation: `feedbackDrawerIn ${theme.custom.motion.fast} ${theme.custom.motion.easing}`,
          },
          '@keyframes feedbackDrawerIn': {
            from: { transform: 'scale(0)', opacity: 0 },
            to: { transform: 'scale(1)', opacity: 1 },
          },
        })}
      >
        <Box sx={{ height: '100%', overflowY: 'auto', p: { xs: 3, sm: 4 } }}>
          <Stack spacing={3} sx={{ width: 'min(100%, 896px)', mx: 'auto' }}>
            <Stack
              direction="row"
              spacing={2}
              sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Typography id={drawerTitleId} component="h2" variant="h3">
                {strings.admin.feedbackInboxHeading}
              </Typography>
              <IconButton
                sx={{ minWidth: 44, minHeight: 44 }}
                aria-label={strings.admin.closeFeedback}
                onClick={() => setOpen(false)}
              >
                <AppIcon name="close" />
              </IconButton>
            </Stack>

            {listener.status === 'error' ? (
              <Typography role="alert" color="error.main">
                {strings.admin.feedbackLoadError}
              </Typography>
            ) : listener.status !== 'ready' ? (
              <Typography color="text.secondary">
                {strings.admin.feedbackLoading}
              </Typography>
            ) : feedback.length === 0 ? (
              <Typography color="text.secondary">{strings.admin.noFeedback}</Typography>
            ) : (
              <Stack spacing={2}>
                {feedback.map((item) => (
                  <FeedbackMessage key={item.id} feedback={item} />
                ))}
              </Stack>
            )}
          </Stack>
        </Box>
      </Dialog>
    </>
  );
}

function FeedbackMessage({ feedback }: { feedback: MemberFeedback }) {
  const setFeedbackRead = useWriteOperation('setFeedbackRead');
  const deleteFeedback = useWriteOperation('deleteFeedback');
  const { confirm } = useConfirmation();
  const { enqueueSnackbar } = useSnackbar();
  const busy = setFeedbackRead.isPending || deleteFeedback.isPending;

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(feedback.message);
      enqueueSnackbar(strings.admin.feedbackCopied, { severity: 'success' });
    } catch {
      enqueueSnackbar(strings.admin.feedbackCopyError, { severity: 'error' });
    }
  };

  const onDelete = async () => {
    if (!(await confirm(strings.admin.confirmDeleteFeedback))) return;
    await deleteFeedback.execute(feedback.id);
  };

  const actionFailed =
    setFeedbackRead.state.status === 'failure' ||
    deleteFeedback.state.status === 'failure';

  return (
    <NestedSurface>
      <Stack spacing={2}>
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Stack
            direction="row"
            useFlexGap
            spacing={2}
            sx={{ flexWrap: 'wrap', overflowWrap: 'anywhere', alignItems: 'center' }}
          >
            <Typography component="h3" sx={{ fontWeight: feedback.isRead ? 600 : 800 }}>
              {feedback.memberName}
            </Typography>
            {!feedback.isRead ? (
              <StatusChip tone="primary" label={strings.admin.unreadFeedback} />
            ) : null}
          </Stack>
        </Stack>
        <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {feedback.message}
        </Typography>
        <Stack
          direction="row"
          sx={{
            flexWrap: 'wrap',
            gap: 1,
            '& button': {
              px: 1,
              minWidth: 44,
              minHeight: 44,
              gap: 1,
              fontSize: '0.8125rem',
            },
          }}
        >
          <AppButton
            variant="text"
            disabled={busy}
            onClick={() => void setFeedbackRead.execute(feedback.id, !feedback.isRead)}
          >
            <AppIcon name={feedback.isRead ? 'undo' : 'check-circle'} size={16} />
            {feedback.isRead
              ? strings.admin.markFeedbackUnread
              : strings.admin.markFeedbackRead}
          </AppButton>
          <AppButton
            variant="text"
            color="inherit"
            aria-label={strings.admin.copyFeedback}
            onClick={() => void onCopy()}
          >
            <AppIcon name="copy" size={16} />
            {strings.admin.copyShort}
          </AppButton>
          <AppButton
            variant="text"
            color="error"
            aria-label={strings.admin.deleteFeedback}
            disabled={busy}
            onClick={() => void onDelete()}
          >
            <AppIcon name="delete" size={16} />
            {strings.admin.deleteShort}
          </AppButton>
        </Stack>
        {actionFailed ? (
          <Typography role="alert" color="error.main">
            {strings.admin.feedbackActionError}
          </Typography>
        ) : null}
      </Stack>
    </NestedSurface>
  );
}
