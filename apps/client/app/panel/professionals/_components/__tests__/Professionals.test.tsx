import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import Professionals from '../Professionals';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import deleteEmployeeAction from '@/app/actions/delete-employee';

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

function makeEmployee(id: number, name: string) {
  return {
    id,
    name,
    image: `https://ui-avatars.com/api/?name=${name}`,
    employeeScheduleId: '123e4567-e89b-42d3-a456-426614174000',
    services: [],
  };
}

const employees = [
  makeEmployee(1, 'Carlos'),
  makeEmployee(2, 'Pedro'),
  makeEmployee(3, 'João'),
];

// O segundo profissional, para garantir que não se exclui sempre o primeiro.
function clickDeleteOnSecondProfessional() {
  fireEvent.click(
    screen.getAllByRole('button', { name: 'Excluir profissional' })[1],
  );
}

describe('Professionals deletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      employees,
      setEmployees,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(deleteEmployeeAction)
      .mockResolvedValue({ data: null, ok: true, error: '' });
  });

  it('should only ask for confirmation when the trash button is clicked', () => {
    render(<Professionals />);

    clickDeleteOnSecondProfessional();

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(deleteEmployeeAction).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
  });

  it('should warn that the appointments of the professional will be deleted', () => {
    render(<Professionals />);

    clickDeleteOnSecondProfessional();

    expect(
      screen.getByText(/Todos os agendamentos relacionados a ele serão/),
    ).toBeInTheDocument();
  });

  it('should not delete anything when the confirmation is cancelled', () => {
    render(<Professionals />);

    clickDeleteOnSecondProfessional();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteEmployeeAction).not.toHaveBeenCalled();
    expect(setEmployees).not.toHaveBeenCalled();
  });

  it('should delete the chosen professional after confirmation', async () => {
    render(<Professionals />);

    clickDeleteOnSecondProfessional();
    // Com o diálogo aberto o resto da página fica oculto, então só há um botão.
    fireEvent.click(
      screen.getByRole('button', { name: 'Excluir profissional' }),
    );

    await waitFor(() => expect(setEmployees).toHaveBeenCalledTimes(1));
    expect(deleteEmployeeAction).toHaveBeenCalledTimes(1);
    expect(deleteEmployeeAction).toHaveBeenCalledWith(2);

    const updateList = setEmployees.mock.calls[0][0];
    expect(updateList(employees)).toEqual([employees[0], employees[2]]);
  });
});
