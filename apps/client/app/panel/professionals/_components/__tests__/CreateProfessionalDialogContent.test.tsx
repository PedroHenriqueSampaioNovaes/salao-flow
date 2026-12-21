import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import CreateProfessionalDialogContent from '../CreateProfessionalDialogContent';

import { usePanelContext } from '@/src/common/contexts/panel-context';
import { Dialog } from '@/src/components/ui/dialog-form';

import createEmployeeAction from '@/app/actions/create-employee';
import getEmployeeSchedulesAction from '@/app/actions/get-employee-schedules';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/create-employee', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/app/actions/get-employee-schedules', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const DEFAULT_SCHEDULE_ID = '123e4567-e89b-42d3-a456-426614174000';
const OTHER_SCHEDULE_ID = '223e4567-e89b-42d3-a456-426614174000';

const setEmployees = jest.fn();

function makeSchedule(id: string, name: string, isDefault: boolean) {
  return {
    id,
    name,
    barbershop: 'barbearia',
    isDefault,
    employeeScheduleWeekdays: [],
  };
}

const createdEmployee = {
  id: 10,
  name: 'Carlos (salvo pelo servidor)',
  image: 'https://ui-avatars.com/api/?name=Carlos',
  employeeScheduleId: DEFAULT_SCHEDULE_ID,
  services: [],
};

const existingEmployee = {
  id: 1,
  name: 'Pedro',
  image: 'https://ui-avatars.com/api/?name=Pedro',
  employeeScheduleId: OTHER_SCHEDULE_ID,
  services: [],
};

function renderDialog() {
  const closeDialog = jest.fn();

  render(
    <Dialog open>
      <CreateProfessionalDialogContent closeDialog={closeDialog} />
    </Dialog>,
  );

  return { closeDialog };
}

function mockSchedules(schedules: ReturnType<typeof makeSchedule>[]) {
  jest
    .mocked(getEmployeeSchedulesAction)
    .mockResolvedValue({ data: schedules, ok: true, error: '' });
}

async function fillNameAndSubmit(name: string) {
  // Garante que os expedientes já foram carregados antes de preencher.
  await screen.findByRole('option', { name: 'Padrão' });

  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Criar' }));
}

describe('CreateProfessionalDialogContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      setEmployees,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(createEmployeeAction)
      .mockResolvedValue({ data: createdEmployee, ok: true, error: '' });
  });

  describe('without a default schedule', () => {
    beforeEach(() => {
      mockSchedules([makeSchedule(DEFAULT_SCHEDULE_ID, 'Padrão', false)]);
    });

    it('should block the submit and ask for a schedule', async () => {
      const { closeDialog } = renderDialog();

      await fillNameAndSubmit('Carlos');

      expect(
        await screen.findByText(
          'É obrigatório definir um expediente para este funcionário.',
        ),
      ).toBeInTheDocument();
      expect(createEmployeeAction).not.toHaveBeenCalled();
      expect(setEmployees).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
    });
  });

  describe('with a default schedule', () => {
    beforeEach(() => {
      mockSchedules([
        makeSchedule(OTHER_SCHEDULE_ID, 'Manhã', false),
        makeSchedule(DEFAULT_SCHEDULE_ID, 'Padrão', true),
      ]);
    });

    it('should send the name and the default schedule without an image', async () => {
      renderDialog();

      await fillNameAndSubmit('Carlos');

      await waitFor(() =>
        expect(createEmployeeAction).toHaveBeenCalledTimes(1),
      );
      expect(createEmployeeAction).toHaveBeenCalledWith({
        name: 'Carlos',
        employeeScheduleId: DEFAULT_SCHEDULE_ID,
        image: undefined,
      });
    });

    it('should append the created professional keeping the existing ones, then close', async () => {
      const { closeDialog } = renderDialog();

      await fillNameAndSubmit('Carlos');

      await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));
      expect(showSuccessToast).toHaveBeenCalledWith(
        'Profissional criado com sucesso!',
      );
      expect(showErrorToast).not.toHaveBeenCalled();

      const updateList = setEmployees.mock.calls[0][0];
      expect(updateList([existingEmployee])).toEqual([
        existingEmployee,
        createdEmployee,
      ]);
    });

    it('should keep the list and the dialog untouched when the creation fails', async () => {
      jest.mocked(createEmployeeAction).mockResolvedValue({
        data: null,
        ok: false,
        error: 'Falha ao criar',
      });

      const { closeDialog } = renderDialog();

      await fillNameAndSubmit('Carlos');

      await waitFor(() =>
        expect(showErrorToast).toHaveBeenCalledWith('Falha ao criar'),
      );
      expect(setEmployees).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('should show a fallback message when the API fails without an error message', async () => {
      jest
        .mocked(createEmployeeAction)
        .mockResolvedValue({ data: null, ok: false, error: '' });

      renderDialog();

      await fillNameAndSubmit('Carlos');

      await waitFor(() =>
        expect(showErrorToast).toHaveBeenCalledWith(
          'Erro ao criar profissional.',
        ),
      );
      expect(setEmployees).not.toHaveBeenCalled();
    });
  });
});
