import { fireEvent, render, screen } from '@testing-library/react';

import NewAppointmentDialog from '../NewAppointmentDialog';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { showErrorToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

jest.mock('../NewAppointmentDialogContent', () => ({
  __esModule: true,
  default: () => <div data-testid="new-appointment-content" />,
}));

const NO_EMPLOYEES_MESSAGE =
  'Nenhum funcionário disponível para agendamento! Cadastre um para continuar.';

function mockEmployees(employees: { id: number; name: string }[]) {
  jest
    .mocked(usePanelContext)
    .mockReturnValue({ employees } as unknown as ReturnType<
      typeof usePanelContext
    >);
}

function clickNewAppointment() {
  fireEvent.click(screen.getByRole('button', { name: /novo agendamento/i }));
}

describe('NewAppointmentDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('when the barbershop has no employees', () => {
    beforeEach(() => mockEmployees([]));

    it('should not open the dialog and should show an error toast', () => {
      render(<NewAppointmentDialog />);

      clickNewAppointment();

      expect(showErrorToast).toHaveBeenCalledTimes(1);
      expect(showErrorToast).toHaveBeenCalledWith(NO_EMPLOYEES_MESSAGE);
      expect(
        screen.queryByTestId('new-appointment-content'),
      ).not.toBeInTheDocument();
    });

    it('should show the toast again on every attempt to open', () => {
      render(<NewAppointmentDialog />);

      clickNewAppointment();
      clickNewAppointment();

      expect(showErrorToast).toHaveBeenCalledTimes(2);
      expect(
        screen.queryByTestId('new-appointment-content'),
      ).not.toBeInTheDocument();
    });
  });

  describe('when the barbershop has employees', () => {
    beforeEach(() => mockEmployees([{ id: 1, name: 'João' }]));

    it('should open the dialog without showing an error toast', async () => {
      render(<NewAppointmentDialog />);

      expect(
        screen.queryByTestId('new-appointment-content'),
      ).not.toBeInTheDocument();

      clickNewAppointment();

      expect(
        await screen.findByTestId('new-appointment-content'),
      ).toBeInTheDocument();
      expect(showErrorToast).not.toHaveBeenCalled();
    });
  });
});
