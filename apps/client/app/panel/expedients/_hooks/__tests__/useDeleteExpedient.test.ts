import { act, renderHook } from '@testing-library/react';

import { useDeleteExpedient } from '../useDeleteExpedient';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteExpedientAction from '@/app/actions/delete-expedient';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/delete-expedient', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setExpedients = jest.fn();
const setEmployees = jest.fn();

const expedients = [
  { id: 'default', name: 'Padrão', isDefault: true },
  { id: 'morning', name: 'Manhã', isDefault: false },
  { id: 'night', name: 'Noite', isDefault: false },
];

const employees = [
  { id: 1, name: 'Carlos', employeeScheduleId: 'morning' },
  { id: 2, name: 'Pedro', employeeScheduleId: 'night' },
  { id: 3, name: 'João', employeeScheduleId: 'default' },
  { id: 4, name: 'Lucas', employeeScheduleId: 'morning' },
];

describe('useDeleteExpedient', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      expedients,
      setExpedients,
      setEmployees,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteExpedientAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should remove only the chosen expedient and move only its employees to the default one', async () => {
    const { result } = renderHook(() => useDeleteExpedient());

    act(() => result.current.requestDelete('morning'));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteExpedientAction).toHaveBeenCalledTimes(1);
    expect(deleteExpedientAction).toHaveBeenCalledWith('morning');

    const updateExpedients = setExpedients.mock.calls[0][0];
    expect(updateExpedients(expedients)).toEqual([
      expedients[0],
      expedients[2],
    ]);

    const updateEmployees = setEmployees.mock.calls[0][0];
    expect(updateEmployees(employees)).toEqual([
      { ...employees[0], employeeScheduleId: 'default' },
      employees[1],
      employees[2],
      { ...employees[3], employeeScheduleId: 'default' },
    ]);

    expect(showSuccessToast).toHaveBeenCalledWith(
      'Expediente excluído com sucesso!',
    );
    expect(result.current.expedientToDelete).toBeNull();
  });

  it('should keep expedients and employees untouched when the deletion fails', async () => {
    jest.mocked(deleteExpedientAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Não é possível deletar o expediente padrão.',
    });

    const { result } = renderHook(() => useDeleteExpedient());

    act(() => result.current.requestDelete('default'));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(setExpedients).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledWith(
      'Não é possível deletar o expediente padrão.',
    );
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(result.current.expedientToDelete).toBeNull();
  });

  it('should not call the API when the deletion was cancelled before confirming', async () => {
    const { result } = renderHook(() => useDeleteExpedient());

    act(() => result.current.requestDelete('morning'));
    act(() => result.current.cancelDelete());
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteExpedientAction).not.toHaveBeenCalled();
    expect(setExpedients).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
  });
});
