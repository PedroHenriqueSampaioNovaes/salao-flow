import { act, renderHook } from '@testing-library/react';

import { useDeleteBlockedTime } from '../useDeleteBlockedTime';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteBlockedTimesAction from '@/app/actions/delete-blocked-times';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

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

function makeBlockedTime(id: string) {
  return {
    id,
    name: `Bloqueio ${id}`,
    initialDate: '2026-03-10T12:00:00.000Z',
    finalDate: '2026-03-10T15:00:00.000Z',
    barbershopId: 1,
    employees: [],
  };
}

const blockedTimes = [
  makeBlockedTime('block-1'),
  makeBlockedTime('block-2'),
  makeBlockedTime('block-3'),
];

describe('useDeleteBlockedTime', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      setBlockedTimes,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteBlockedTimesAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should not call the API when confirming without a selected block', async () => {
    const { result } = renderHook(() => useDeleteBlockedTime());

    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteBlockedTimesAction).not.toHaveBeenCalled();
    expect(setBlockedTimes).not.toHaveBeenCalled();
  });

  it('should not call the API when the deletion was cancelled before confirming', async () => {
    const { result } = renderHook(() => useDeleteBlockedTime());

    act(() => result.current.requestDelete('block-2'));
    expect(result.current.blockedTimeToDelete).toBe('block-2');

    act(() => result.current.cancelDelete());
    expect(result.current.blockedTimeToDelete).toBeNull();

    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteBlockedTimesAction).not.toHaveBeenCalled();
    expect(setBlockedTimes).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('should delete only the chosen block from the list after confirmation', async () => {
    const { result } = renderHook(() => useDeleteBlockedTime());

    act(() => result.current.requestDelete('block-2'));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteBlockedTimesAction).toHaveBeenCalledTimes(1);
    expect(deleteBlockedTimesAction).toHaveBeenCalledWith('block-2');
    expect(showSuccessToast).toHaveBeenCalledWith(
      'Bloqueio de horário excluído com sucesso!',
    );
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(result.current.blockedTimeToDelete).toBeNull();

    expect(setBlockedTimes).toHaveBeenCalledTimes(1);
    const updateList = setBlockedTimes.mock.calls[0][0];
    expect(updateList(blockedTimes)).toEqual([
      blockedTimes[0],
      blockedTimes[2],
    ]);
  });

  it('should keep the block in the list and show the error when deletion fails', async () => {
    jest.mocked(deleteBlockedTimesAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao excluir',
    });

    const { result } = renderHook(() => useDeleteBlockedTime());

    act(() => result.current.requestDelete('block-2'));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteBlockedTimesAction).toHaveBeenCalledWith('block-2');
    expect(setBlockedTimes).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledWith('Falha ao excluir');
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(result.current.blockedTimeToDelete).toBeNull();
  });
});
