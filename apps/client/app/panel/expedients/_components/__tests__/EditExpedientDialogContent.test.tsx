import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import EditExpedientDialogContent from '../EditExpedientDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import updateExpedientAction from '@/app/actions/update-expedient';

import { showErrorToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/update-expedient', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const EXPEDIENT_ID = 'schedule-1';

const setExpedients = jest.fn();

function workingDay(
  weekday: number,
  start: string,
  end: string,
  startLunch: string | null = '12:00',
  endLunch: string | null = '13:00',
) {
  return { weekday, isWorkingDay: true, start, end, startLunch, endLunch };
}

function dayOff(weekday: number) {
  return {
    weekday,
    isWorkingDay: false,
    start: null,
    end: null,
    startLunch: null,
    endLunch: null,
  };
}

// Fora de ordem de propósito: a API não garante a ordem dos dias.
const weekdays = [
  workingDay(3, '10:00', '19:00'),
  dayOff(7),
  workingDay(1, '08:00', '17:00'),
  workingDay(6, '09:00', '13:00', null, null), // sábado sem almoço
  workingDay(2, '09:00', '18:00', '11:30', '12:30'),
  workingDay(5, '09:00', '20:00'),
  workingDay(4, '09:00', '18:00'),
];

const expedient = {
  id: EXPEDIENT_ID,
  name: 'Comercial',
  isDefault: false,
  employeeScheduleWeekdays: weekdays,
};

const unchangedWeekdays = weekdays.map((day) =>
  day.isWorkingDay
    ? day
    : {
        ...day,
        start: '09:00',
        end: '18:00',
        startLunch: '12:00',
        endLunch: '13:00',
      },
);

function expectedWeekdays(
  changedWeekday: number,
  changes: Partial<(typeof unchangedWeekdays)[number]>,
) {
  return unchangedWeekdays.map((day) =>
    day.weekday === changedWeekday ? { ...day, ...changes } : day,
  );
}

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <Dialog open>
      <EditExpedientDialogContent
        expedientId={EXPEDIENT_ID}
        closeDialog={closeDialog}
      />
    </Dialog>,
  );

  return { closeDialog };
}

function getDay(name: string) {
  const card = screen.getByRole('checkbox', { name }).closest('label')!
    .parentElement!.parentElement!;

  return {
    toggleWorkingDay: () =>
      fireEvent.click(within(card).getByRole('checkbox', { name })),
    toggleLunch: () =>
      fireEvent.click(within(card).getByRole('checkbox', { name: 'Almoço' })),
    times: () =>
      Array.from(card.querySelectorAll<HTMLInputElement>('input[type="time"]')),
  };
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: /salvar|editar/i }));
}

async function submitAndGetPayload() {
  submit();

  await waitFor(() => expect(updateExpedientAction).toHaveBeenCalledTimes(1));

  return jest.mocked(updateExpedientAction).mock.calls[0];
}

describe('EditExpedientDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      expedients: [expedient],
      setExpedients,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest.mocked(updateExpedientAction).mockResolvedValue({
      data: expedient as never,
      ok: true,
      error: '',
    });
  });

  it('should send the same schedule when nothing was changed, keeping days without lunch', async () => {
    renderDialog();

    const [id, payload] = await submitAndGetPayload();

    expect(id).toBe(EXPEDIENT_ID);
    expect(payload).toEqual({
      name: 'Comercial',
      weekdays: unchangedWeekdays,
    });
  });

  it('should send null lunch times when the lunch break is turned off', async () => {
    renderDialog();

    getDay('Terça-feira').toggleLunch();
    const [, payload] = await submitAndGetPayload();

    expect(payload.weekdays).toEqual(
      expectedWeekdays(2, { startLunch: null, endLunch: null }),
    );
  });

  it('should send the default lunch times when the lunch break is turned on', async () => {
    renderDialog();

    getDay('Sábado').toggleLunch();
    const [, payload] = await submitAndGetPayload();

    expect(payload.weekdays).toEqual(
      expectedWeekdays(6, { startLunch: '12:00', endLunch: '13:00' }),
    );
  });

  it('should change only the edited day, even when the API returns the days out of order', async () => {
    renderDialog();

    const monday = getDay('Segunda-feira');
    expect(monday.times().map((input) => input.value)).toEqual([
      '08:00',
      '17:00',
      '12:00',
      '13:00',
    ]);

    fireEvent.change(monday.times()[0], { target: { value: '07:00' } });
    const [, payload] = await submitAndGetPayload();

    expect(payload.weekdays).toEqual(expectedWeekdays(1, { start: '07:00' }));
  });

  it('should send valid default times when a day off becomes a working day', async () => {
    renderDialog();

    const sunday = getDay('Domingo');
    expect(sunday.times()).toHaveLength(0);

    sunday.toggleWorkingDay();
    const [, payload] = await submitAndGetPayload();

    expect(payload.weekdays).toEqual(
      expectedWeekdays(7, { isWorkingDay: true }),
    );
  });

  it('should keep the dialog open, the list intact and the typed data when the API fails', async () => {
    jest.mocked(updateExpedientAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao atualizar',
    });
    const { closeDialog } = renderDialog();

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Verão' },
    });
    submit();

    await waitFor(() =>
      expect(showErrorToast).toHaveBeenCalledWith('Falha ao atualizar'),
    );
    expect(setExpedients).not.toHaveBeenCalled();
    expect(closeDialog).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nome')).toHaveValue('Verão');
  });
});
