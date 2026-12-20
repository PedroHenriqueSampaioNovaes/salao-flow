import { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useEditServiceForm } from '../useEditServiceForm';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import updateServiceAction from '@/app/actions/update-service';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/update-service', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const SERVICE_ID = '123e4567-e89b-42d3-a456-426614174000';
const setServices = jest.fn();

// Valores diferentes dos padrões do formulário (ativo e para todos).
const service = {
  id: SERVICE_ID,
  barbershop_id: 1,
  name: 'Barba',
  description: 'Com toalha quente',
  price: 5000,
  duration: 45,
  status: false,
  assignToAllEmployees: false,
  employees: [
    { id: 2, name: 'Carlos' },
    { id: 3, name: 'Pedro' },
  ],
};

const otherService = { ...service, id: 'other-service', name: 'Corte' };

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

async function submitWithoutChanges() {
  const closeDialog = jest.fn();
  const { result } = renderHook(
    () => useEditServiceForm({ serviceId: SERVICE_ID, closeDialog }),
    { wrapper: Wrapper },
  );

  await act(async () => {
    await result.current.handleSubmit();
  });

  return { closeDialog };
}

describe('useEditServiceForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      services: [otherService, service],
      setServices,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(updateServiceAction)
      .mockResolvedValue({ data: service, ok: true, error: '' });
  });

  it('should preserve status and chosen professionals when saved without changes', async () => {
    await submitWithoutChanges();

    expect(updateServiceAction).toHaveBeenCalledTimes(1);
    expect(updateServiceAction).toHaveBeenCalledWith(SERVICE_ID, {
      name: 'Barba',
      description: 'Com toalha quente',
      price: 5000,
      duration: 45,
      status: false,
      assignToAllEmployees: false,
      employeeIds: [2, 3],
    });
  });

  it('should replace only the edited service with the server response', async () => {
    const serverResponse = { ...service, name: 'Barba (salva pelo servidor)' };
    jest
      .mocked(updateServiceAction)
      .mockResolvedValue({ data: serverResponse, ok: true, error: '' });

    const { closeDialog } = await submitWithoutChanges();

    expect(closeDialog).toHaveBeenCalledTimes(1);

    const updateList = setServices.mock.calls[0][0];
    expect(updateList([otherService, service])).toEqual([
      otherService,
      serverResponse,
    ]);
  });
});
