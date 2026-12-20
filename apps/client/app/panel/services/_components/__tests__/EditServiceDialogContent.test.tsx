import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import EditServiceDialogContent from '../EditServiceDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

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

function buildService(price: number) {
  return {
    id: SERVICE_ID,
    barbershop_id: 1,
    name: 'Corte',
    description: null,
    price,
    duration: 30,
    status: true,
    assignToAllEmployees: true,
    employees: [{ id: 1, name: 'João' }],
  };
}

function mockContext(price: number) {
  jest.mocked(usePanelContext).mockReturnValue({
    employees: [{ id: 1, name: 'João' }],
    services: [buildService(price)],
    setServices: jest.fn(),
  } as unknown as ReturnType<typeof usePanelContext>);

  jest
    .mocked(updateServiceAction)
    .mockResolvedValue({ data: buildService(price), ok: true, error: '' });
}

describe('EditServiceDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([5000, 895, 6999])(
    'should keep the price at %i cents when only the name is edited',
    async (price) => {
      mockContext(price);

      render(
        <QueryClientProvider client={new QueryClient()}>
          <Dialog open>
            <EditServiceDialogContent
              serviceId={SERVICE_ID}
              closeDialog={jest.fn()}
            />
          </Dialog>
        </QueryClientProvider>,
      );

      fireEvent.change(screen.getByLabelText('Nome'), {
        target: { value: 'Corte degradê' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

      await waitFor(() => expect(updateServiceAction).toHaveBeenCalledTimes(1));
      expect(updateServiceAction).toHaveBeenCalledWith(
        SERVICE_ID,
        expect.objectContaining({ name: 'Corte degradê', price }),
      );
    },
  );
});
