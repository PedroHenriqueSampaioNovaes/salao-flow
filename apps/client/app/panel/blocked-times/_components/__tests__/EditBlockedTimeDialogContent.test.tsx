import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import EditBlockedTimeDialogContent from '../EditBlockedTimeDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import updateBlockedTimesAction from '@/app/actions/update-blocked-times';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/update-blocked-times', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const BLOCKED_TIME_ID = 'block-1';

const setBlockedTimes = jest.fn();

const employees = [
  { id: 1, name: 'Carlos' },
  { id: 2, name: 'Pedro' },
  { id: 3, name: 'João' },
];

// "Hoje" para a barbearia: 10/03/2026 (12:00 em São Paulo).
const barbershop = {
  timezone: 'America/Sao_Paulo',
  instantLocalTime: '2026-03-10T15:00:00.000Z',
};

function makeBlockedTime(initialDate: string, finalDate: string) {
  return {
    id: BLOCKED_TIME_ID,
    name: 'Folga',
    initialDate,
    finalDate,
    barbershopId: 1,
    employees: [employees[0], employees[1]],
  };
}

// Bloqueio futuro: 12/03 09:00 até 12/03 18:00 (horário de São Paulo).
const futureBlockedTime = makeBlockedTime(
  '2026-03-12T12:00:00.000Z',
  '2026-03-12T21:00:00.000Z',
);

// Bloqueio em andamento: começou em 08/03 09:00, antes de "hoje".
const inProgressBlockedTime = makeBlockedTime(
  '2026-03-08T12:00:00.000Z',
  '2026-03-12T21:00:00.000Z',
);

function mockContext(blockedTime: ReturnType<typeof makeBlockedTime>) {
  jest.mocked(usePanelContext).mockReturnValue({
    blockedTimes: [blockedTime],
    setBlockedTimes,
    employees,
    barbershop,
  } as unknown as ReturnType<typeof usePanelContext>);

  jest.mocked(updateBlockedTimesAction).mockResolvedValue({
    data: blockedTime,
    ok: true,
    error: '',
  });
}

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <Dialog open>
      <EditBlockedTimeDialogContent
        blockedTimeId={BLOCKED_TIME_ID}
        closeDialog={closeDialog}
      />
    </Dialog>,
  );

  return { closeDialog };
}

function getInput(id: string) {
  return document.getElementById(id) as HTMLInputElement;
}

function toggleProfessional(name: string) {
  const combobox = screen.getByRole('combobox');

  if (combobox.getAttribute('aria-expanded') !== 'true') {
    fireEvent.click(combobox);
  }

  fireEvent.click(screen.getByRole('checkbox', { name }));
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
}

describe('EditBlockedTimeDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should send the changed fields and the new selection of professionals', async () => {
    mockContext(futureBlockedTime);
    renderDialog();

    fireEvent.change(screen.getByLabelText('Nome do bloqueio'), {
      target: { value: 'Férias' },
    });
    fireEvent.change(getInput('finalDate'), {
      target: { value: '2026-03-14' },
    });
    fireEvent.change(getInput('finalTime'), { target: { value: '12:00' } });

    // Remove Pedro e inclui João: o servidor substitui toda a lista.
    toggleProfessional('Pedro');
    toggleProfessional('João');

    submit();

    await waitFor(() =>
      expect(updateBlockedTimesAction).toHaveBeenCalledTimes(1),
    );
    expect(updateBlockedTimesAction).toHaveBeenCalledWith(BLOCKED_TIME_ID, {
      name: 'Férias',
      initialDate: '2026-03-12',
      initialTime: '09:00',
      finalDate: '2026-03-14',
      finalTime: '12:00',
      employeeIds: [1, 3],
    });
  });

  it('should not allow saving a block without professionals', async () => {
    mockContext(futureBlockedTime);
    renderDialog();

    toggleProfessional('Carlos');
    toggleProfessional('Pedro');

    submit();

    expect(
      await screen.findByText('Selecione pelo menos um profissional.'),
    ).toBeInTheDocument();
    expect(updateBlockedTimesAction).not.toHaveBeenCalled();
  });

  // Regressão: os inputs de data têm `min` igual a "hoje". Sem `noValidate` no
  // formulário, o navegador barrava o envio de um bloqueio que já começou.
  it('should allow saving a block that already started (start date before today)', async () => {
    mockContext(inProgressBlockedTime);
    const { closeDialog } = renderDialog();

    submit();

    await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));
    expect(updateBlockedTimesAction).toHaveBeenCalledTimes(1);
    expect(updateBlockedTimesAction).toHaveBeenCalledWith(
      BLOCKED_TIME_ID,
      expect.objectContaining({
        initialDate: '2026-03-08',
        initialTime: '09:00',
        finalDate: '2026-03-12',
        finalTime: '18:00',
      }),
    );
  });
});
