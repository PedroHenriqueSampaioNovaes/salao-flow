import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import Expedients from '../Expedients';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteExpedientAction from '@/app/actions/delete-expedient';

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

const expedients = [
  { id: 'default', name: 'Padrão', isDefault: true },
  { id: 'morning', name: 'Manhã', isDefault: false },
  { id: 'night', name: 'Noite', isDefault: false },
];

describe('Expedients deletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      expedients,
      setExpedients,
      setEmployees: jest.fn(),
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteExpedientAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should delete the expedient of the clicked row only after confirmation', async () => {
    render(<Expedients />);

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Excluir expediente' })[2],
    );

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(deleteExpedientAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir expediente' }));

    await waitFor(() => expect(setExpedients).toHaveBeenCalledTimes(1));
    expect(deleteExpedientAction).toHaveBeenCalledTimes(1);
    expect(deleteExpedientAction).toHaveBeenCalledWith('night');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
