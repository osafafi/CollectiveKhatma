import { useState, type PropsWithChildren } from 'react';
import { strings } from '@/content/strings.ar';
import { DailyDuaContext } from './dailyDuaContext';
import { DuaDialog } from './DuaDialog';

/** Above the khatma interrupt: the final reader's daily prayer survives teardown. */
export function DailyDuaProvider({ children }: PropsWithChildren) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  return (
    <DailyDuaContext.Provider
      value={(next) => {
        setText(next);
        setOpen(true);
      }}
    >
      {children}
      <DuaDialog
        id="daily-dua"
        open={open}
        title={strings.dailyDua.title}
        text={text}
        onClose={() => setOpen(false)}
      />
    </DailyDuaContext.Provider>
  );
}
