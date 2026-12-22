import { act, renderHook } from '@testing-library/react';

import { useEditBlockedTimeForm } from '../useEditBlockedTimeForm';

import { usePanelContext } from '@/src/common/contexts/panel-context';

import updateBlockedTimesAction from '@/app/actions/update-blocked-times';

import { showErrorToast, showSuccessToast } from '@/src/common/lib/toast';

jest.mock('@/src/common/contexts/panel-context', () => ({
  usePanelContext: jest.fn(),
}));

jest.mock('@/app/actions/update-blocked-times', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/src/common/lib/toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
}));

const BLOCKED_TIME_ID = 'block-2';
const SAO_PAULO = 'America/Sao_Paulo'; // UTC-3, sem horário de verão
const TOKYO = 'Asia/Tokyo'; // UTC+9

const setBlockedTimes = jest.fn();

const employees = [
  { id: 2, name: 'Carlos' },
  { id: 5, name: 'Pedro' },
];

function makeBlockedTime(
  id: string,
  initialDate = '2026-03-10T12:05:00.000Z',
  finalDate = '2026-03-10T15:00:00.000Z',
) {
  return {
    id,
    name: `Bloqueio ${id}`,
    initialDate,
    finalDate,
    barbershopId: 1,
    employees,
  };
}

function mockContext(
  blockedTimes: ReturnType<typeof makeBlockedTime>[],
  timezone = SAO_PAULO,
) {
  jest.mocked(usePanelContext).mockReturnValue({
    blockedTimes,
    setBlockedTimes,
    employees,
    barbershop: {
      timezone,
      instantLocalTime: '2026-03-10T15:00:00.000Z',
    },
  } as unknown as ReturnType<typeof usePanelContext>);
}

async function submitWithoutChanges() {
  const closeDialog = jest.fn();
  const { result } = renderHook(() =>
    useEditBlockedTimeForm({ blockedTimeId: BLOCKED_TIME_ID, closeDialog }),
  );

  await act(async () => {
    await result.current.handleSubmit();
  });

  return { closeDialog };
}

describe('useEditBlockedTimeForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    const blockedTime = makeBlockedTime(BLOCKED_TIME_ID);
    mockContext([blockedTime]);

    jest
      .mocked(updateBlockedTimesAction)
      .mockResolvedValue({ data: blockedTime, ok: true, error: '' });
  });

  // Salvar sem mexer em nada não pode deslocar o bloqueio: o instante UTC
  // vindo do servidor precisa voltar como a mesma data/hora locais.
  describe('saving without changes', () => {
    it.each([
      [
        'a single-digit hour',
        SAO_PAULO,
        '2026-03-10T12:05:00.000Z',
        '2026-03-10T15:00:00.000Z',
        ['2026-03-10', '09:05', '2026-03-10', '12:00'],
      ],
      [
        'local midnight and a UTC day change',
        SAO_PAULO,
        '2026-03-10T03:00:00.000Z',
        '2026-03-11T02:59:00.000Z',
        ['2026-03-10', '00:00', '2026-03-10', '23:59'],
      ],
      [
        'a time zone ahead of UTC',
        TOKYO,
        '2026-03-10T20:30:00.000Z',
        '2026-03-11T01:00:00.000Z',
        ['2026-03-11', '05:30', '2026-03-11', '10:00'],
      ],
    ])(
      'should send back the original local date and time for %s',
      async (_label, timezone, initialDate, finalDate, expected) => {
        const blockedTime = makeBlockedTime(
          BLOCKED_TIME_ID,
          initialDate,
          finalDate,
        );
        mockContext([blockedTime], timezone);

        await submitWithoutChanges();

        const [initialDay, initialTime, finalDay, finalTime] = expected;

        expect(updateBlockedTimesAction).toHaveBeenCalledTimes(1);
        expect(updateBlockedTimesAction).toHaveBeenCalledWith(
          BLOCKED_TIME_ID,
          {
            name: `Bloqueio ${BLOCKED_TIME_ID}`,
            initialDate: initialDay,
            initialTime,
            finalDate: finalDay,
            finalTime,
            employeeIds: [2, 5],
          },
        );
      },
    );

    it('should send the professionals as numbers', async () => {
      await submitWithoutChanges();

      const [, payload] = jest.mocked(updateBlockedTimesAction).mock.calls[0];

      expect(payload.employeeIds).toEqual([2, 5]);
      expect(payload.employeeIds.every((id) => typeof id === 'number')).toBe(
        true,
      );
    });
  });

  describe('after the request', () => {
    const otherBefore = makeBlockedTime('block-1');
    const edited = makeBlockedTime(BLOCKED_TIME_ID);
    const otherAfter = makeBlockedTime('block-3');

    beforeEach(() => {
      mockContext([otherBefore, edited, otherAfter]);
    });

    it('should replace only the edited block with the server response, keeping the order', async () => {
      const serverResponse = { ...edited, name: 'Salvo pelo servidor' };
      jest
        .mocked(updateBlockedTimesAction)
        .mockResolvedValue({ data: serverResponse, ok: true, error: '' });

      const { closeDialog } = await submitWithoutChanges();

      expect(closeDialog).toHaveBeenCalledTimes(1);
      expect(showSuccessToast).toHaveBeenCalledWith(
        'Bloqueio de horário atualizado com sucesso!',
      );
      expect(showErrorToast).not.toHaveBeenCalled();

      const updateList = setBlockedTimes.mock.calls[0][0];
      expect(updateList([otherBefore, edited, otherAfter])).toEqual([
        otherBefore,
        serverResponse,
        otherAfter,
      ]);
    });

    it('should keep the list and the dialog untouched when the update fails', async () => {
      jest.mocked(updateBlockedTimesAction).mockResolvedValue({
        data: null,
        ok: false,
        error: 'Falha ao atualizar',
      });

      const { closeDialog } = await submitWithoutChanges();

      expect(showErrorToast).toHaveBeenCalledWith('Falha ao atualizar');
      expect(setBlockedTimes).not.toHaveBeenCalled();
      expect(closeDialog).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('should show a fallback message when the API fails without an error message', async () => {
      jest
        .mocked(updateBlockedTimesAction)
        .mockResolvedValue({ data: null, ok: false, error: '' });

      await submitWithoutChanges();

      expect(showErrorToast).toHaveBeenCalledWith(
        'Erro ao atualizar bloqueio de horário.',
      );
      expect(setBlockedTimes).not.toHaveBeenCalled();
    });
  });
});
