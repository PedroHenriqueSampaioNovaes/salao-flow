import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import CreateExpedientDialogContent from '../CreateExpedientDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import createExpedientAction from '@/app/actions/create-expedient';

import { showErrorToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/create-expedient', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setExpedients = jest.fn();

const createdExpedient = { id: 'schedule-2', name: 'Verão' };

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <Dialog open>
      <CreateExpedientDialogContent closeDialog={closeDialog} />
    </Dialog>,
  );

  return { closeDialog };
}

function fillName(value: string) {
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value } });
}

// O índice 0 é o domingo; a segunda-feira é o índice 1.
function getMondayTime(field: 'start' | 'end') {
  return document.querySelector<HTMLInputElement>(
    `input[name="weekdays.1.${field}"]`,
  )!;
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
}

describe('CreateExpedientDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      setExpedients,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest.mocked(createExpedientAction).mockResolvedValue({
      data: createdExpedient as never,
      ok: true,
      error: '',
    });
  });

  it('should send the seven days with the default times, using 7 for Sunday', async () => {
    const { closeDialog } = renderDialog();

    fillName('Verão');
    submit();

    await waitFor(() => expect(closeDialog).toHaveBeenCalled());

    const [payload] = jest.mocked(createExpedientAction).mock.calls[0];
    expect(payload.name).toBe('Verão');
    expect([...payload.weekdays].sort((a, b) => a.weekday - b.weekday)).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        isWorkingDay: true,
        start: '09:00',
        startLunch: '12:00',
        endLunch: '13:00',
        end: '18:00',
      })),
    );

    const addToList = setExpedients.mock.calls[0][0];
    expect(addToList([])).toEqual([createdExpedient]);
  });

  it('should keep the dialog open, the list intact and the typed data when the API fails', async () => {
    jest.mocked(createExpedientAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao criar',
    });
    const { closeDialog } = renderDialog();

    fillName('Verão');
    submit();

    await waitFor(() =>
      expect(showErrorToast).toHaveBeenCalledWith('Falha ao criar'),
    );
    expect(setExpedients).not.toHaveBeenCalled();
    expect(closeDialog).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nome')).toHaveValue('Verão');
  });

  it('should not send a name shorter than 3 characters', async () => {
    renderDialog();

    fillName('Ab');
    submit();

    expect(
      await screen.findByText('Nome precisa ter no mínimo 3 caracteres.'),
    ).toBeInTheDocument();
    expect(createExpedientAction).not.toHaveBeenCalled();
  });

  it('should not send an incomplete time and should only mark that field as invalid', async () => {
    renderDialog();

    fillName('Verão');
    fireEvent.change(getMondayTime('start'), { target: { value: '' } });
    submit();

    await waitFor(() =>
      expect(getMondayTime('start')).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(getMondayTime('end')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText(/HH:MM/)).not.toBeInTheDocument();
    expect(createExpedientAction).not.toHaveBeenCalled();
  });

  it('should not let an empty time hidden by a day off block the submission', async () => {
    renderDialog();

    fillName('Verão');
    fireEvent.change(getMondayTime('start'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Segunda-feira' }));
    submit();

    await waitFor(() => expect(createExpedientAction).toHaveBeenCalled());
    const [payload] = jest.mocked(createExpedientAction).mock.calls[0];
    expect(payload.weekdays[1]).toMatchObject({
      weekday: 1,
      isWorkingDay: false,
      start: '09:00',
    });
  });
});
