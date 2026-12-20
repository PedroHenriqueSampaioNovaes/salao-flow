import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import CreateServiceDialogContent from '../CreateServiceDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import createServiceAction from '@/app/actions/create-service';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/create-service', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const setServices = jest.fn();

const createdService = {
  id: '223e4567-e89b-42d3-a456-426614174000',
  barbershop_id: 1,
  name: 'Corte (salvo pelo servidor)',
  description: null,
  price: 6999,
  duration: 30,
  status: true,
  assignToAllEmployees: true,
  employees: [{ id: 1, name: 'João' }],
};

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <Dialog open>
        <CreateServiceDialogContent closeDialog={closeDialog} />
      </Dialog>
    </QueryClientProvider>,
  );

  return { closeDialog };
}

function fillAndSubmit(price: string) {
  fireEvent.change(screen.getByLabelText('Nome'), {
    target: { value: 'Corte' },
  });
  fireEvent.change(screen.getByLabelText('Preço'), {
    target: { value: price },
  });
  fireEvent.change(screen.getByLabelText('Tempo (em minutos)'), {
    target: { value: '30' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
}

describe('CreateServiceDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      employees: [{ id: 1, name: 'João' }],
      setServices,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(createServiceAction)
      .mockResolvedValue({ data: createdService, ok: true, error: '' });
  });

  it.each([
    ['R$ 50,00', 5000],
    ['R$ 8,95', 895],
    ['R$ 69,99', 6999],
  ])('should send %s to the API as %i cents', async (typed, cents) => {
    renderDialog();

    fillAndSubmit(typed);

    await waitFor(() => expect(createServiceAction).toHaveBeenCalledTimes(1));
    expect(createServiceAction).toHaveBeenCalledWith(
      expect.objectContaining({ price: cents }),
    );
  });

  it('should append the service returned by the server and close the dialog', async () => {
    const { closeDialog } = renderDialog();
    const existing = { ...createdService, id: 'existing', name: 'Barba' };

    fillAndSubmit('R$ 69,99');

    await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));

    const updateList = setServices.mock.calls[0][0];
    expect(updateList([existing])).toEqual([existing, createdService]);
  });
});
