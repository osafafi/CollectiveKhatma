import { Box } from '@mui/material';
import { strings } from '@/content/strings.ar';
import type { Person } from '@/domain/types';

export function MemberName({
  person,
  hasStatusChip = false,
}: {
  person: Pick<Person, 'name' | 'enabled'>;
  hasStatusChip?: boolean;
}) {
  if (person.enabled) return <>{person.name}</>;
  return (
    <>
      <Box
        component="span"
        sx={{ color: 'text.secondary', textDecoration: 'line-through' }}
      >
        {person.name}
      </Box>
      {!hasStatusChip && ' (' + strings.admin.disabledBadge + ')'}
    </>
  );
}
