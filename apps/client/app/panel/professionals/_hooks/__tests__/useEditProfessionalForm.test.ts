import { act, renderHook } from '@testing-library/react';

import { useEditProfessionalForm } from '../useEditProfessionalForm';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import updateEmployeeAction from '@/app/actions/update-employee';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/update-employee', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const EMPLOYEE_ID = 2;
const SCHEDULE_ID = '123e4567-e89b-42d3-a456-426614174000';
const OTHER_SCHEDULE_ID = '223e4567-e89b-42d3-a456-426614174000';

const setEmployees = jest.fn();

function makeEmployee(id: number, name: string, employeeScheduleId: string) {
  return {
    id,
    name,
    image: `https://ui-avatars.com/api/?name=${name}`,
    employeeScheduleId,
    services: [],
  };
}

// O profissional editado fica no meio da lista, para garantir que não se
// altera sempre o primeiro nem o último.
const first = makeEmployee(1, 'Carlos', OTHER_SCHEDULE_ID);
const edited = makeEmployee(EMPLOYEE_ID, 'Pedro', SCHEDULE_ID);
const last = makeEmployee(3, 'João', OTHER_SCHEDULE_ID);

const expedients = [
  { id: SCHEDULE_ID, name: 'Padrão' },
  { id: OTHER_SCHEDULE_ID, name: 'Manhã' },
];

async function submitWithoutChanges() {
  const closeDialog = jest.fn();
  const { result } = renderHook(() =>
    useEditProfessionalForm({ employeeId: EMPLOYEE_ID, closeDialog }),
  );

  await act(async () => {
    await result.current.handleSubmit();
  });

  return { closeDialog, result };
}

describe('useEditProfessionalForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      employees: [first, edited, last],
      setEmployees,
      expedients,
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(updateEmployeeAction)
      .mockResolvedValue({ data: edited, ok: true, error: '' });
  });

  it('should send the current values of the edited professional when saved without changes', async () => {
    await submitWithoutChanges();

    expect(updateEmployeeAction).toHaveBeenCalledTimes(1);
    expect(updateEmployeeAction).toHaveBeenCalledWith(EMPLOYEE_ID, {
      name: 'Pedro',
      employeeScheduleId: SCHEDULE_ID,
    });
  });

  it('should replace only the edited professional with the server response, keeping the order', async () => {
    const serverResponse = { ...edited, name: 'Pedro (salvo pelo servidor)' };
    jest
      .mocked(updateEmployeeAction)
      .mockResolvedValue({ data: serverResponse, ok: true, error: '' });

    const { closeDialog } = await submitWithoutChanges();

    expect(closeDialog).toHaveBeenCalledTimes(1);
    expect(showSuccessToast).toHaveBeenCalledWith(
      'Profissional atualizado com sucesso!',
    );
    expect(showErrorToast).not.toHaveBeenCalled();

    const updateList = setEmployees.mock.calls[0][0];
    expect(updateList([first, edited, last])).toEqual([
      first,
      serverResponse,
      last,
    ]);
  });

  it('should keep the list and the dialog untouched when the update fails', async () => {
    jest.mocked(updateEmployeeAction).mockResolvedValue({
      data: null,
      ok: false,
      error: 'Falha ao atualizar',
    });

    const { closeDialog } = await submitWithoutChanges();

    expect(showErrorToast).toHaveBeenCalledWith('Falha ao atualizar');
    expect(setEmployees).not.toHaveBeenCalled();
    expect(closeDialog).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
  });
});
