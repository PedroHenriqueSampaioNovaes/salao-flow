import { act, renderHook } from '@testing-library/react';

import { useDeleteProfessional } from '../useDeleteProfessional';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteEmployeeAction from '@/app/actions/delete-employee';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/delete-employee', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setEmployees = jest.fn();

function makeEmployee(id: number) {
  return {
    id,
    name: `Profissional ${id}`,
    image: `https://ui-avatars.com/api/?name=Profissional${id}`,
    employeeScheduleId: '123e4567-e89b-42d3-a456-426614174000',
    services: [],
  };
}

const employees = [makeEmployee(1), makeEmployee(2), makeEmployee(3)];

describe('useDeleteProfessional', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      setEmployees,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteEmployeeAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should not call the API when confirming without a selected professional', async () => {
    const { result } = renderHook(() => useDeleteProfessional());

    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteEmployeeAction).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
  });

  it('should not call the API when the deletion was cancelled before confirming', async () => {
    const { result } = renderHook(() => useDeleteProfessional());

    act(() => result.current.requestDelete(2));
    expect(result.current.professionalToDelete).toBe(2);

    act(() => result.current.cancelDelete());
    expect(result.current.professionalToDelete).toBeNull();

    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteEmployeeAction).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('should delete only the chosen professional from the list after confirmation', async () => {
    const { result } = renderHook(() => useDeleteProfessional());

    act(() => result.current.requestDelete(2));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteEmployeeAction).toHaveBeenCalledTimes(1);
    expect(deleteEmployeeAction).toHaveBeenCalledWith(2);
    expect(showSuccessToast).toHaveBeenCalledWith(
      'Profissional excluído com sucesso!',
    );
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(result.current.professionalToDelete).toBeNull();

    expect(setEmployees).toHaveBeenCalledTimes(1);
    const updateList = setEmployees.mock.calls[0][0];
    expect(updateList(employees)).toEqual([employees[0], employees[2]]);
  });

  it('should keep the professional in the list and show the error when deletion fails', async () => {
    jest.mocked(deleteEmployeeAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao excluir',
    });

    const { result } = renderHook(() => useDeleteProfessional());

    act(() => result.current.requestDelete(2));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteEmployeeAction).toHaveBeenCalledWith(2);
    expect(setEmployees).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledWith('Falha ao excluir');
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(result.current.professionalToDelete).toBeNull();
  });
});
