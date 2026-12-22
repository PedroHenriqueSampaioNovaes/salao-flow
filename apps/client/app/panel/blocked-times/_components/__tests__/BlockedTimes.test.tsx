import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import BlockedTimes from '../BlockedTimes';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteBlockedTimesAction from '@/app/actions/delete-blocked-times';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/delete-blocked-times', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setBlockedTimes = jest.fn();

function makeBlockedTime(id: string, name: string) {
  return {
    id,
    name,
    initialDate: '2026-03-10T12:00:00.000Z',
    finalDate: '2026-03-10T15:00:00.000Z',
    barbershopId: 1,
    employees: [{ id: 1, name: 'Carlos' }],
  };
}

const blockedTimes = [
  makeBlockedTime('block-1', 'Folga'),
  makeBlockedTime('block-2', 'Consulta médica'),
  makeBlockedTime('block-3', 'Curso'),
];

// O segundo bloqueio, para garantir que não se exclui sempre o primeiro.
function clickDeleteOnSecondBlockedTime() {
  fireEvent.click(
    screen.getAllByRole('button', { name: 'Excluir horário bloqueado' })[1],
  );
}

describe('BlockedTimes deletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      barbershop: { timezone: 'America/Sao_Paulo' },
      blockedTimes,
      setBlockedTimes,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteBlockedTimesAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should only ask for confirmation when the trash button is clicked', () => {
    render(<BlockedTimes />);

    clickDeleteOnSecondBlockedTime();

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(deleteBlockedTimesAction).not.toHaveBeenCalled();
    expect(setBlockedTimes).not.toHaveBeenCalled();
  });

  it('should not delete anything when the confirmation is cancelled', () => {
    render(<BlockedTimes />);

    clickDeleteOnSecondBlockedTime();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteBlockedTimesAction).not.toHaveBeenCalled();
    expect(setBlockedTimes).not.toHaveBeenCalled();
  });

  it('should delete the chosen block after confirmation', async () => {
    render(<BlockedTimes />);

    clickDeleteOnSecondBlockedTime();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir bloqueio' }));

    await waitFor(() => expect(setBlockedTimes).toHaveBeenCalledTimes(1));
    expect(deleteBlockedTimesAction).toHaveBeenCalledTimes(1);
    expect(deleteBlockedTimesAction).toHaveBeenCalledWith('block-2');

    const updateList = setBlockedTimes.mock.calls[0][0];
    expect(updateList(blockedTimes)).toEqual([
      blockedTimes[0],
      blockedTimes[2],
    ]);
  });
});
