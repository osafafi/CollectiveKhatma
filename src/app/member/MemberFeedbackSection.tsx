import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { useWriteOperation } from '@/app/operations';
import { AppButton, AppTextField, CollapsibleCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import {
  FEEDBACK_MAX_CHARACTERS,
  isValidFeedbackMessage,
  normalizeFeedbackMessage,
} from '@/domain/feedback';
import { useMemberIdentity } from './memberIdentityContext';

interface MemberFeedbackSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Collapsible member-to-admin feedback form. */
export function MemberFeedbackSection({
  open,
  onOpenChange,
}: MemberFeedbackSectionProps) {
  const { memberId, member } = useMemberIdentity();
  const submitFeedback = useWriteOperation('submitFeedback');
  const [message, setMessage] = useState('');
  const normalizedMessage = normalizeFeedbackMessage(message);
  const canSubmit =
    member !== undefined && isValidFeedbackMessage(message) && !submitFeedback.isPending;
  const characterCount = `${toWesternDigits(message.length)} / ${toWesternDigits(
    FEEDBACK_MAX_CHARACTERS,
  )}`;

  const onSubmit = async () => {
    if (!member) return;
    const outcome = await submitFeedback.execute(
      memberId,
      member.name,
      normalizedMessage,
    );
    if (outcome.status === 'success') setMessage('');
  };

  return (
    <CollapsibleCard
      icon="message"
      title={strings.settings.feedbackTitle}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Stack spacing={2}>
        <AppTextField
          label={strings.settings.feedbackLabel}
          value={message}
          multiline
          minRows={4}
          error={message.length > 0 && !isValidFeedbackMessage(message)}
          helperText={strings.settings.feedbackHelper}
          onChange={(event) => {
            setMessage(event.target.value);
            submitFeedback.reset();
          }}
          slotProps={{ htmlInput: { maxLength: FEEDBACK_MAX_CHARACTERS } }}
        />
        <Typography
          variant="body2"
          color="text.secondary"
          aria-label={strings.settings.feedbackCharacterCount}
        >
          {characterCount}
        </Typography>
        <Box>
          <AppButton onClick={() => void onSubmit()} disabled={!canSubmit}>
            {strings.settings.sendFeedback}
          </AppButton>
        </Box>
        {submitFeedback.state.status === 'success' ? (
          <Typography role="status" color="success.main">
            {strings.settings.feedbackSent}
          </Typography>
        ) : submitFeedback.state.status === 'failure' ? (
          <Typography role="alert" color="error.main">
            {strings.settings.feedbackSendError}
          </Typography>
        ) : null}
      </Stack>
    </CollapsibleCard>
  );
}
