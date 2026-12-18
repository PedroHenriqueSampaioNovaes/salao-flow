import { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useNewAppointmentDialog } from '../useNewAppointmentDialog';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import getEmployeesAction from '@/app/actions/get-employees';
import getAvailableTimeSlotsForBookingAction from '@/app/actions/get-available-time-slots-for-booking';
import createAppointmentAction from '@/app/actions/create-appointment';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/get-employees', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/app/actions/get-available-time-slots-for-booking', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/app/actions/create-appointment', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const SLUG = 'barbearia-teste';
const SERVICE_ID = '123e4567-e89b-42d3-a456-426614174000';
const OTHER_SERVICE_ID = '223e4567-e89b-42d3-a456-426614174000';

const employees = [
  {
    id: 1,
    employeeScheduleId: 'schedule-1',
    name: 'João',
    image: '',
    services: [{ id: SERVICE_ID, name: 'Corte', price: 5000 }],
  },
  {
    id: 2,
    employeeScheduleId: 'schedule-2',
    name: 'Carlos',
    image: '',
    services: [{ id: OTHER_SERVICE_ID, name: 'Barba', price: 3000 }],
  },
];

const timeSlots = {
  date: '2026-12-17',
  employees: [
    {
      id: 1,
      name: 'João',
      date: '2026-12-17',
      availableSlots: ['09:00', '09:30'],
    },
    {
      id: 2,
      name: 'Carlos',
      date: '2026-12-18',
      availableSlots: ['10:00'],
    },
  ],
};

function createWrapper(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

async function renderReadyHook(closeDialog = jest.fn()) {
  const rendered = renderHook(() => useNewAppointmentDialog({ closeDialog }), {
    wrapper: createWrapper(),
  });

  await waitFor(() => expect(rendered.result.current.isReady).toBe(true));

  return { ...rendered, closeDialog };
}

function fillValidForm(
  methods: ReturnType<typeof useNewAppointmentDialog>['methods'],
) {
  methods.setValue('name', 'Maria Silva');
  methods.setValue('email', 'maria@email.com');
  methods.setValue('phone', '(11) 90000-0000');
  methods.setValue('serviceIds', [SERVICE_ID]);
  methods.setValue('time', '09:30');
}

async function submit(
  result: Awaited<ReturnType<typeof renderReadyHook>>['result'],
) {
  await act(async () => {
    await result.current.methods.handleSubmit(result.current.onSubmit)();
  });
}

describe('useNewAppointmentDialog', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(usePanelContext).mockReturnValue({
      barbershop: { slug: SLUG },
      services: [],
      expedients: [],
    } as unknown as ReturnType<typeof usePanelContext>);

    jest
      .mocked(getEmployeesAction)
      .mockResolvedValue({ data: employees, ok: true, error: '' });

    jest
      .mocked(getAvailableTimeSlotsForBookingAction)
      .mockResolvedValue({ data: timeSlots, ok: true, error: '' });
  });

  describe('isReady', () => {
    it('should be false until employees and slots are loaded', async () => {
      const { result } = renderHook(
        () => useNewAppointmentDialog({ closeDialog: jest.fn() }),
        { wrapper: createWrapper() },
      );

      expect(result.current.isReady).toBe(false);

      await waitFor(() => expect(result.current.isReady).toBe(true));
    });

    it('should not trust cached slots: stays false until the slots are refetched on mount', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      // Cache de uma abertura anterior do diálogo (horários possivelmente velhos).
      queryClient.setQueryData(['employees'], employees);
      queryClient.setQueryData(['availableSlots', SLUG], timeSlots);

      let resolveSlots!: (value: {
        data: typeof timeSlots;
        ok: true;
        error: '';
      }) => void;
      jest.mocked(getAvailableTimeSlotsForBookingAction).mockReturnValue(
        new Promise((resolve) => {
          resolveSlots = resolve;
        }),
      );

      const { result } = renderHook(
        () => useNewAppointmentDialog({ closeDialog: jest.fn() }),
        { wrapper: createWrapper(queryClient) },
      );

      await waitFor(() =>
        expect(getAvailableTimeSlotsForBookingAction).toHaveBeenCalled(),
      );
      expect(result.current.isReady).toBe(false);

      await act(async () => {
        resolveSlots({ data: timeSlots, ok: true, error: '' });
      });

      await waitFor(() => expect(result.current.isReady).toBe(true));
    });

    it('should stay false and show a toast when the slots request fails', async () => {
      // A queryFn devolve undefined em caso de falha e o React Query loga um erro.
      jest.spyOn(console, 'error').mockImplementation(() => {});

      jest.mocked(getAvailableTimeSlotsForBookingAction).mockResolvedValue({
        data: null,
        ok: false,
        error: 'Falha ao buscar horários',
      });

      const { result } = renderHook(
        () => useNewAppointmentDialog({ closeDialog: jest.fn() }),
        { wrapper: createWrapper() },
      );

      await waitFor(() =>
        expect(showErrorToast).toHaveBeenCalledWith('Falha ao buscar horários'),
      );
      expect(result.current.isReady).toBe(false);
    });

    it('should stay false when the barbershop has no employees', async () => {
      jest
        .mocked(getEmployeesAction)
        .mockResolvedValue({ data: [], ok: true, error: '' });

      const { result } = renderHook(
        () => useNewAppointmentDialog({ closeDialog: jest.fn() }),
        { wrapper: createWrapper() },
      );

      await waitFor(() =>
        expect(getAvailableTimeSlotsForBookingAction).toHaveBeenCalled(),
      );
      expect(result.current.isReady).toBe(false);
    });
  });

  describe('onSelectEmployee', () => {
    it('should default to the first employee and use their next available date', async () => {
      const { result } = await renderReadyHook();

      expect(result.current.selectedEmployeeId).toBe(1);
      expect(result.current.methods.getValues('employeeId')).toBe(1);
      expect(result.current.methods.getValues('date')).toBe('2026-12-17');
    });

    it('should reset services and time and move to the new employee date', async () => {
      const { result } = await renderReadyHook();

      act(() => {
        result.current.methods.setValue('serviceIds', [SERVICE_ID]);
        result.current.methods.setValue('time', '09:30');
      });

      act(() => {
        result.current.onSelectEmployee(2);
      });

      await waitFor(() =>
        expect(result.current.methods.getValues('date')).toBe('2026-12-18'),
      );
      expect(result.current.selectedEmployeeId).toBe(2);
      expect(result.current.methods.getValues('employeeId')).toBe(2);
      expect(result.current.methods.getValues('serviceIds')).toEqual([]);
      expect(result.current.methods.getValues('time')).toBe('');
      expect(result.current.selectedEmployeeServices).toEqual(
        employees[1].services,
      );
    });
  });

  describe('onSubmit', () => {
    it('should create the appointment with the barbershop slug, toast and close the dialog on success', async () => {
      jest.mocked(createAppointmentAction).mockResolvedValue({
        data: {},
        ok: true,
        error: '',
      } as Awaited<ReturnType<typeof createAppointmentAction>>);

      const { result, closeDialog } = await renderReadyHook();
      act(() => fillValidForm(result.current.methods));

      await submit(result);

      expect(createAppointmentAction).toHaveBeenCalledTimes(1);
      expect(createAppointmentAction).toHaveBeenCalledWith({
        barbershopSlug: SLUG,
        employeeId: 1,
        serviceIds: [SERVICE_ID],
        date: '2026-12-17',
        time: '09:30',
        name: 'Maria Silva',
        email: 'maria@email.com',
        phone: '(11) 90000-0000',
      });
      expect(showSuccessToast).toHaveBeenCalledWith(
        'Agendamento realizado com sucesso!',
      );
      expect(showErrorToast).not.toHaveBeenCalled();
      expect(closeDialog).toHaveBeenCalledTimes(1);
    });

    it('should show the API error, keep the dialog open and preserve the form on failure', async () => {
      jest.mocked(createAppointmentAction).mockResolvedValue({
        data: null,
        ok: false,
        error: 'Horário indisponível.',
      });

      const { result, closeDialog } = await renderReadyHook();
      act(() => fillValidForm(result.current.methods));

      await submit(result);

      expect(showErrorToast).toHaveBeenCalledWith('Horário indisponível.');
      expect(showSuccessToast).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
      expect(result.current.methods.getValues()).toMatchObject({
        name: 'Maria Silva',
        email: 'maria@email.com',
        phone: '(11) 90000-0000',
        serviceIds: [SERVICE_ID],
        time: '09:30',
      });
    });

    it('should fall back to a generic message when the API returns no error text', async () => {
      jest.mocked(createAppointmentAction).mockResolvedValue({
        data: null,
        ok: false,
        error: '',
      });

      const { result, closeDialog } = await renderReadyHook();
      act(() => fillValidForm(result.current.methods));

      await submit(result);

      expect(showErrorToast).toHaveBeenCalledWith(
        'Erro ao realizar agendamento.',
      );
      expect(closeDialog).not.toHaveBeenCalled();
    });

    it('should not call the API when the form is invalid', async () => {
      const { result, closeDialog } = await renderReadyHook();

      act(() => {
        result.current.methods.setValue('name', 'Maria Silva');
        result.current.methods.setValue('email', 'maria@email.com');
        result.current.methods.setValue('phone', '(11) 90000-0000');
        result.current.methods.setValue('time', '09:30');
        // sem serviços selecionados
      });

      await submit(result);

      expect(createAppointmentAction).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
      expect(
        result.current.methods.getFieldState('serviceIds').error?.message,
      ).toBe('Selecione ao menos um serviço.');
    });
  });
});
