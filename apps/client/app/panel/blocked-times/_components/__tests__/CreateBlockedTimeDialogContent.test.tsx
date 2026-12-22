import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import CreateBlockedTimeDialogContent from '../CreateBlockedTimeDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import createBlockedTimeAction from '@/app/actions/create-blocked-time';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/create-blocked-time', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setBlockedTimes = jest.fn();

const employees = [
  { id: 1, name: 'Carlos' },
  { id: 2, name: 'Pedro' },
];

const createdBlockedTime = {
  id: 'new-block',
  name: 'Folga (salva pelo servidor)',
  initialDate: '2026-03-12T12:00:00.000Z',
  finalDate: '2026-03-13T21:30:00.000Z',
  barbershopId: 1,
  employees,
};

const existingBlockedTime = {
  ...createdBlockedTime,
  id: 'existing-block',
  name: 'Curso',
};

function mockContext(instantLocalTime = '2026-03-10T15:00:00.000Z') {
  jest.mocked(usePanelContext).mockReturnValue({
    barbershop: { timezone: 'America/Sao_Paulo', instantLocalTime },
    employees,
    setBlockedTimes,
  } as unknown as ReturnType<typeof usePanelContext>);
}

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <Dialog open>
      <CreateBlockedTimeDialogContent closeDialog={closeDialog} />
    </Dialog>,
  );

  return { closeDialog };
}

function getInput(id: string) {
  return document.getElementById(id) as HTMLInputElement;
}

function selectProfessional(name: string) {
  const combobox = screen.getByRole('combobox');

  if (combobox.getAttribute('aria-expanded') !== 'true') {
    fireEvent.click(combobox);
  }

  fireEvent.click(screen.getByRole('checkbox', { name }));
}

function fillName(name = 'Folga') {
  fireEvent.change(screen.getByLabelText('Nome do bloqueio'), {
    target: { value: name },
  });
}

function fillPeriod() {
  fireEvent.change(getInput('initialDate'), {
    target: { value: '2026-03-12' },
  });
  fireEvent.change(getInput('initialTime'), { target: { value: '09:00' } });
  fireEvent.change(getInput('finalDate'), { target: { value: '2026-03-13' } });
  fireEvent.change(getInput('finalTime'), { target: { value: '18:30' } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
}

function fillEverythingAndSubmit() {
  fillName();
  selectProfessional('Pedro');
  selectProfessional('Carlos');
  fillPeriod();
  submit();
}

describe('CreateBlockedTimeDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockContext();

    jest
      .mocked(createBlockedTimeAction)
      .mockResolvedValue({ data: createdBlockedTime, ok: true, error: '' });
  });

  describe('default dates', () => {
    it('should default both dates to today in the barbershop time zone', () => {
      renderDialog();

      expect(getInput('initialDate').value).toBe('2026-03-10');
      expect(getInput('finalDate').value).toBe('2026-03-10');
    });

    it('should default to the local day even when UTC is already on the next day', () => {
      // 02:30 UTC de 11/03 ainda é 23:30 de 10/03 em São Paulo.
      mockContext('2026-03-11T02:30:00.000Z');

      renderDialog();

      expect(getInput('initialDate').value).toBe('2026-03-10');
      expect(getInput('finalDate').value).toBe('2026-03-10');
    });
  });

  describe('payload', () => {
    it('should send the typed values with the professionals as numbers', async () => {
      renderDialog();

      fillEverythingAndSubmit();

      await waitFor(() =>
        expect(createBlockedTimeAction).toHaveBeenCalledTimes(1),
      );
      expect(createBlockedTimeAction).toHaveBeenCalledWith({
        name: 'Folga',
        initialDate: '2026-03-12',
        initialTime: '09:00',
        finalDate: '2026-03-13',
        finalTime: '18:30',
        employeeIds: [2, 1],
      });
    });

    it('should not send anything without a professional', async () => {
      renderDialog();

      fillName();
      fillPeriod();
      submit();

      expect(
        await screen.findByText('Selecione pelo menos um profissional.'),
      ).toBeInTheDocument();
      expect(createBlockedTimeAction).not.toHaveBeenCalled();
    });

    it('should not send anything without start and end times', async () => {
      renderDialog();

      fillName();
      selectProfessional('Pedro');
      submit();

      expect(
        await screen.findByText(
          'O horário inicial tem que seguir o formato HH:mm.',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText('O horário final tem que seguir o formato HH:mm.'),
      ).toBeInTheDocument();
      expect(createBlockedTimeAction).not.toHaveBeenCalled();
    });
  });

  describe('after the request', () => {
    it('should append the block returned by the server, keeping the existing ones, then close', async () => {
      const { closeDialog } = renderDialog();

      fillEverythingAndSubmit();

      await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));
      expect(showSuccessToast).toHaveBeenCalledWith(
        'Bloqueio de horário criado com sucesso!',
      );
      expect(showErrorToast).not.toHaveBeenCalled();

      const updateList = setBlockedTimes.mock.calls[0][0];
      expect(updateList([existingBlockedTime])).toEqual([
        existingBlockedTime,
        createdBlockedTime,
      ]);
    });

    it('should keep the list and the dialog untouched when the creation fails', async () => {
      jest.mocked(createBlockedTimeAction).mockResolvedValue({
        data: null,
        ok: false,
        error: 'Falha ao criar',
      });

      const { closeDialog } = renderDialog();

      fillEverythingAndSubmit();

      await waitFor(() =>
        expect(showErrorToast).toHaveBeenCalledWith('Falha ao criar'),
      );
      expect(setBlockedTimes).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('should show a fallback message when the API fails without an error message', async () => {
      jest
        .mocked(createBlockedTimeAction)
        .mockResolvedValue({ data: null, ok: false, error: '' });

      renderDialog();

      fillEverythingAndSubmit();

      await waitFor(() =>
        expect(showErrorToast).toHaveBeenCalledWith(
          'Erro ao criar bloqueio de horário.',
        ),
      );
      expect(setBlockedTimes).not.toHaveBeenCalled();
    });
  });
});
