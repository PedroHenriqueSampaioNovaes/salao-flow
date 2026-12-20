import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import Services from '../Services';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteServiceAction from '@/app/actions/delete-service';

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

const services = [
  { id: 'service-1', name: 'Corte', price: 5000, duration: 30, status: true },
  { id: 'service-2', name: 'Barba', price: 3000, duration: 20, status: true },
];

function renderServices() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Services />
    </QueryClientProvider>,
  );
}

// O segundo serviço, para garantir que não se exclui sempre o primeiro.
function clickDeleteOnSecondService() {
  fireEvent.click(
    screen.getAllByRole('button', { name: 'Excluir serviço' })[1],
  );
}

describe('Services deletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      services,
      setServices,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteServiceAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should only ask for confirmation when the trash button is clicked', () => {
    renderServices();

    clickDeleteOnSecondService();

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(deleteServiceAction).not.toHaveBeenCalled();
  });

  it('should not delete anything when the confirmation is cancelled', () => {
    renderServices();

    clickDeleteOnSecondService();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteServiceAction).not.toHaveBeenCalled();
    expect(setServices).not.toHaveBeenCalled();
  });

  it('should delete the chosen service after confirmation', async () => {
    renderServices();

    clickDeleteOnSecondService();
    // Com o diálogo aberto o resto da página fica oculto, então só há um botão.
    fireEvent.click(screen.getByRole('button', { name: 'Excluir serviço' }));

    await waitFor(() => expect(setServices).toHaveBeenCalledTimes(1));
    expect(deleteServiceAction).toHaveBeenCalledTimes(1);
    expect(deleteServiceAction).toHaveBeenCalledWith('service-2');

    const updateList = setServices.mock.calls[0][0];
    expect(updateList(services)).toEqual([services[0]]);
  });
});
