import { useState, type ReactElement } from 'react';
import {
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, alpha } from '@mui/material/styles';
import { describe, expect, it, vi } from 'vitest';
import { AppThemeProvider } from '@/app/providers/AppThemeProvider';
import { ConfirmationProvider } from '@/app/providers/ConfirmationProvider';
import { useConfirmation } from '@/app/providers/useConfirmation';
import {
  AppButton,
  AppCheckboxField,
  AppSelectField,
  AppSliderField,
  AppTextField,
  CollapsibleCard,
  NoticeBanner,
  NumberStepper,
  ProgressView,
  StatusChip,
  SurfaceCard,
} from '@/components/primitives';
import { TOKENS } from '@/theme/tokens';
import { createKhatmaTheme } from '@/theme/muiTheme';

function renderThemed(ui: ReactElement) {
  return render(<AppThemeProvider>{ui}</AppThemeProvider>);
}

describe('Shared action and surface primitives', () => {
  it('covers compact, outlined, quiet, link, hero, and clickable-card actions', () => {
    renderThemed(
      <div>
        <SurfaceCard
          title="Series card"
          actions={
            <>
              <AppButton>Save</AppButton>
              <AppButton variant="outlined">Pause</AppButton>
              <AppButton variant="text" color="error" quiet>
                Remove
              </AppButton>
              <AppButton href="#/read" hero>
                Read pages
              </AppButton>
            </>
          }
        >
          <p>Card body</p>
        </SurfaceCard>
        <SurfaceCard title="Open series" href="#/khatma/k1" linkLabel="Open Khatma 1">
          <p>Progress summary</p>
        </SurfaceCard>
      </div>,
    );

    expect(screen.getByRole('heading', { name: 'Series card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'type',
      'button',
    );
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();

    const hero = screen.getByRole('link', { name: 'Read pages' });
    expect(hero).toHaveAttribute('href', '#/read');
    expect(hero).toHaveClass('MuiButton-fullWidth', 'MuiButton-sizeLarge');

    expect(screen.getByRole('link', { name: 'Open Khatma 1' })).toHaveAttribute(
      'href',
      '#/khatma/k1',
    );
  });

  it('puts titleEnd beside the heading without renaming the card', () => {
    renderThemed(
      <SurfaceCard title="Totals" titleEnd={<span>12 badges</span>}>
        <p>Body</p>
      </SurfaceCard>,
    );

    const heading = screen.getByRole('heading', { name: 'Totals' });
    const badge = screen.getByText('12 badges');
    expect(screen.getByRole('region', { name: 'Totals' })).toContainElement(badge);
    expect(heading).not.toContainElement(badge);
    expect(heading.parentElement).toContainElement(badge);
  });

  it('keeps a link card’s actions out of its link area', () => {
    renderThemed(
      <SurfaceCard
        href="#/khatma/k1/read"
        linkLabel="Read my pages"
        actions={<a href="#/khatma/k1/read/7">7</a>}
      >
        <p>Series title</p>
      </SurfaceCard>,
    );

    const card = screen.getByRole('link', { name: 'Read my pages' });
    const action = screen.getByRole('link', { name: '7' });
    expect(card).toHaveTextContent('Series title');
    expect(card).not.toContainElement(action);
    expect(card.closest('section')).toContainElement(action);
  });

  it('keeps entry motion, the gold tone, and caller sx together', () => {
    renderThemed(
      <SurfaceCard title="Gold card" appear={1} tone="gold" sx={{ height: '100%' }}>
        <p>Body</p>
      </SurfaceCard>,
    );

    const card = screen.getByRole('region', { name: 'Gold card' });
    expect(card).toHaveStyle({
      height: '100%',
      borderColor: alpha(TOKENS.light.gold, 0.7),
      animationDelay: '0.06s',
    });
  });

  it.each(['light', 'dark'] as const)(
    'renders blue Wird cards and badges in %s mode',
    (mode) => {
      render(
        <ThemeProvider theme={createKhatmaTheme(mode)}>
          <SurfaceCard title="Daily Wird" tone="wird">
            <StatusChip tone="wird" label="Wird badge" />
          </SurfaceCard>
        </ThemeProvider>,
      );
      expect(screen.getByRole('region', { name: 'Daily Wird' })).toHaveStyle({
        borderColor: alpha(TOKENS[mode].wird, 0.42),
        backgroundImage: TOKENS[mode].wirdCardBg,
      });
      expect(screen.getByText('Wird badge').closest('.MuiChip-root')).toHaveStyle({
        color: TOKENS[mode].wirdInk,
        backgroundColor: TOKENS[mode].wirdSoft,
      });
    },
  );
});

describe('Shared form primitives', () => {
  function FieldsHarness() {
    const [query, setQuery] = useState('');
    const [scope, setScope] = useState('full');
    const [checked, setChecked] = useState(false);
    const [scale, setScale] = useState(3);
    return (
      <div>
        <AppTextField
          label="Search members"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <AppTextField
          label="Pages"
          type="number"
          value="2"
          fieldWidth={96}
          slotProps={{ htmlInput: { min: 1 } }}
          onChange={() => {}}
        />
        <AppTextField
          label="Created date"
          type="date"
          value="2026-07-14"
          onChange={() => {}}
        />
        <AppTextField
          label="Du3a"
          value="Sample"
          multiline
          rows={4}
          slotProps={{ htmlInput: { className: 'quran-text' } }}
          onChange={() => {}}
        />
        <AppSelectField
          label="Scope"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'full', label: 'Full Quran' },
            { value: 'range', label: 'Page range' },
          ]}
        />
        <AppCheckboxField label="Member A" checked={checked} onChange={setChecked} />
        <AppSliderField
          label="Reading size"
          value={scale}
          onChange={setScale}
          min={1}
          max={5}
        />
      </div>
    );
  }

  it('keeps controlled text/search/number/date/multiline and checkbox drafts usable', async () => {
    const user = userEvent.setup();
    renderThemed(<FieldsHarness />);

    const search = screen.getByRole('searchbox', { name: 'Search members' });
    await user.type(search, 'Ali');
    expect(search).toHaveValue('Ali');

    expect(screen.getByRole('spinbutton', { name: 'Pages' })).toHaveAttribute('min', '1');
    expect(screen.getByLabelText('Created date')).toHaveAttribute('type', 'date');
    expect(screen.getByRole('textbox', { name: 'Du3a' })).toHaveClass('quran-text');

    const checkbox = screen.getByRole('checkbox', { name: 'Member A' });
    await user.click(checkbox);
    expect(checkbox).toBeChecked();

    const slider = screen.getByRole('slider', { name: 'Reading size' });
    expect(slider).toHaveAttribute('aria-valuemin', '1');
    expect(slider).toHaveAttribute('aria-valuemax', '5');
    expect(slider).toHaveAttribute('aria-valuenow', '3');
  });

  it('changes a labelled portalled RTL select without losing controlled value', async () => {
    const user = userEvent.setup();
    const { container } = renderThemed(<FieldsHarness />);

    await user.click(screen.getByRole('combobox', { name: 'Scope' }));
    const listbox = screen.getByRole('listbox');
    expect(container).not.toContainElement(listbox);
    expect(listbox.className).toMatch(/mui-rtl-/);
    await user.click(within(listbox).getByRole('option', { name: 'Page range' }));
    expect(screen.getByRole('combobox', { name: 'Scope' })).toHaveTextContent(
      'Page range',
    );
  });
});

describe('Shared numeric and display primitives', () => {
  function StepperHarness() {
    const [value, setValue] = useState(1);
    return (
      <NumberStepper
        label="Pages per round"
        value={value}
        min={1}
        max={2}
        onChange={setValue}
        suffix="pages"
        incrementLabel="Increase"
        decrementLabel="Decrease"
      />
    );
  }

  it('formats stepper values as Arabic digits and enforces min/max bounds', async () => {
    const user = userEvent.setup();
    renderThemed(<StepperHarness />);
    const decrement = screen.getByRole('button', { name: 'Decrease: Pages per round' });
    const increment = screen.getByRole('button', { name: 'Increase: Pages per round' });

    expect(decrement).toBeDisabled();
    expect(screen.getByText('1')).toHaveAttribute('aria-live', 'polite');
    await user.click(increment);
    expect(screen.getByText('2')).toHaveAttribute('aria-live', 'polite');
    expect(increment).toBeDisabled();
  });

  it('pairs semantic text with chips, notices, and clamped accessible progress', () => {
    renderThemed(
      <div>
        <StatusChip tone="warning" label="First warning" />
        <StatusChip tone="accent" label="Completed" />
        <NoticeBanner tone="danger">Returned pages</NoticeBanner>
        <ProgressView value={120} label="Group progress" />
      </div>,
    );

    expect(screen.getByText('First warning')).toBeInTheDocument();
    // The redesign's gold "completed" chip tone.
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Returned pages');
    const progress = screen.getByRole('progressbar', { name: 'Group progress' });
    expect(progress).toHaveAttribute('aria-valuenow', '100');
    expect(progress).toHaveAttribute('aria-valuetext', '100٪');
    expect(screen.getByText('100٪')).toBeInTheDocument();
  });

  function CollapsibleHarness() {
    const [open, setOpen] = useState(false);
    return (
      <CollapsibleCard title="Group progress" open={open} onOpenChange={setOpen}>
        <div data-testid="collapsible-body">hidden details</div>
      </CollapsibleCard>
    );
  }

  it('keeps CollapsibleCard a native details/summary with a rotating chevron', async () => {
    const user = userEvent.setup();
    const { container } = renderThemed(<CollapsibleHarness />);

    const details = container.querySelector('details');
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute('open');
    expect(container.querySelector('.collapsible-chev')).toHaveAttribute(
      'aria-hidden',
      'true',
    );

    await user.click(screen.getByText('Group progress'));
    expect(details).toHaveAttribute('open');
    expect(screen.getByTestId('collapsible-body')).toBeVisible();

    await user.click(screen.getByText('Group progress'));
    expect(details).not.toHaveAttribute('open');
  });
});

describe('Queued confirmation pattern', () => {
  function ConfirmationHarness() {
    const { confirm } = useConfirmation();
    const [result, setResult] = useState('idle');
    const [queueResult, setQueueResult] = useState<string[]>([]);
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            void confirm({
              title: 'Remove member',
              message: 'Remove this member?',
              confirmLabel: 'Remove',
              cancelLabel: 'Keep',
              tone: 'danger',
            }).then((confirmed) => setResult(String(confirmed)));
          }}
        >
          Ask
        </button>
        <button
          type="button"
          onClick={() => {
            void confirm('First question').then((answer) =>
              setQueueResult((current) => [...current, String(answer)]),
            );
            void confirm('Second question').then((answer) =>
              setQueueResult((current) => [...current, String(answer)]),
            );
          }}
        >
          Queue
        </button>
        <output aria-label="result">{result}</output>
        <output aria-label="queue result">{queueResult.join(',')}</output>
      </div>
    );
  }

  function renderConfirmations() {
    return renderThemed(
      <ConfirmationProvider>
        <ConfirmationHarness />
      </ConfirmationProvider>,
    );
  }

  it('resolves false on cancel and true on explicit destructive confirmation', async () => {
    const user = userEvent.setup();
    renderConfirmations();

    await user.click(screen.getByRole('button', { name: 'Ask' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove member' });
    expect(within(dialog).getByText('Remove this member?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Keep' }));
    expect(screen.getByLabelText('result')).toHaveTextContent('false');
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));

    await user.click(screen.getByRole('button', { name: 'Ask' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByLabelText('result')).toHaveTextContent('true');
  });

  it('shows concurrent requests FIFO and resolves each answer independently', async () => {
    const user = userEvent.setup();
    renderConfirmations();

    await user.click(screen.getByRole('button', { name: 'Queue' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('First question');
    await user.click(screen.getByRole('button', { name: 'تأكيد' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Second question');
    await user.click(screen.getByRole('button', { name: 'إلغاء' }));
    expect(screen.getByLabelText('queue result')).toHaveTextContent('true,false');
  });

  it('keeps a portalled RTL dialog keyboard-bound and restores trigger focus', async () => {
    const user = userEvent.setup();
    const { container } = renderConfirmations();
    const ask = screen.getByRole('button', { name: 'Ask' });

    await user.tab();
    expect(ask).toHaveFocus();
    await user.keyboard('{Enter}');

    const dialog = screen.getByRole('dialog', { name: 'Remove member' });
    expect(container).not.toContainElement(dialog);
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(dialog.className).toMatch(/mui-rtl-/);
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Remove' })).toHaveFocus(),
    );

    await user.keyboard('{Escape}');
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(ask).toHaveFocus();
    expect(screen.getByLabelText('result')).toHaveTextContent('false');
  });
});

describe('useConfirmation', () => {
  it('throws when used outside a ConfirmationProvider', () => {
    function Orphan() {
      useConfirmation();
      return null;
    }
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Orphan />)).toThrow(/ConfirmationProvider/);
    consoleError.mockRestore();
  });
});
