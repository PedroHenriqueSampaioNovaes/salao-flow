import { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useDeleteService } from '../useDeleteService';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteServiceAction from '@/app/actions/delete-service';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/delete-service', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setServices = jest.fn();

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

describe('useDeleteService', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      setServices,
    } as unknown as ReturnType<typeof usePanelContext>);
  });

  it('should keep the service in the list and show the error when deletion fails', async () => {
    jest.mocked(deleteServiceAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao excluir',
    });

    const { result } = renderHook(() => useDeleteService(), {
      wrapper: Wrapper,
    });

    act(() => result.current.requestDelete('service-1'));
    await act(async () => {
      await result.current.confirmDelete();
    });

    expect(deleteServiceAction).toHaveBeenCalledWith('service-1');
    expect(setServices).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledWith('Falha ao excluir');
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(result.current.serviceToDelete).toBeNull();
  });
});
