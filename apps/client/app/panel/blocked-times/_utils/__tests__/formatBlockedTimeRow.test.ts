import { formatBlockedTimeRow } from '../formatBlockedTimeRow';

const SAO_PAULO = 'America/Sao_Paulo'; // UTC-3, sem horário de verão
const TOKYO = 'Asia/Tokyo'; // UTC+9

function makeBlockedTime(initialDate: string, finalDate: string) {
  return {
    id: 'block-1',
    name: 'Folga',
    initialDate,
    finalDate,
    barbershopId: 1,
    employees: [],
  };
}

// O separador entre data e hora ("," ou não) varia conforme a versão do ICU.
function dateTime(date: string, time: string) {
  return new RegExp(`^${date.replaceAll('/', '\\/')},? ${time}$`);
}

describe('formatBlockedTimeRow', () => {
  describe('time zone conversion', () => {
    it('should show the start and end in the barbershop time zone, not in UTC', () => {
      const row = formatBlockedTimeRow(
        makeBlockedTime('2026-03-10T12:00:00.000Z', '2026-03-10T15:30:00.000Z'),
        SAO_PAULO,
      );

      expect(row.startLabel).toMatch(dateTime('10/03/2026', '09:00'));
      expect(row.endLabel).toMatch(dateTime('10/03/2026', '12:30'));
    });

    it('should show local midnight as 00:00 of the local day', () => {
      const row = formatBlockedTimeRow(
        makeBlockedTime('2026-03-10T03:00:00.000Z', '2026-03-10T05:00:00.000Z'),
        SAO_PAULO,
      );

      expect(row.startLabel).toMatch(dateTime('10/03/2026', '00:00'));
      expect(row.endLabel).toMatch(dateTime('10/03/2026', '02:00'));
    });

    it('should keep the previous local day when UTC is already on the next day', () => {
      const row = formatBlockedTimeRow(
        makeBlockedTime('2026-03-11T02:30:00.000Z', '2026-03-11T02:59:00.000Z'),
        SAO_PAULO,
      );

      expect(row.startLabel).toMatch(dateTime('10/03/2026', '23:30'));
      expect(row.endLabel).toMatch(dateTime('10/03/2026', '23:59'));
    });

    it('should move to the next local day when the time zone is ahead of UTC', () => {
      const row = formatBlockedTimeRow(
        makeBlockedTime('2026-03-10T20:30:00.000Z', '2026-03-11T01:00:00.000Z'),
        TOKYO,
      );

      expect(row.startLabel).toMatch(dateTime('11/03/2026', '05:30'));
      expect(row.endLabel).toMatch(dateTime('11/03/2026', '10:00'));
    });
  });

  describe('duration', () => {
    it.each([
      ['30 minutes', '2026-03-10T12:00:00.000Z', '2026-03-10T12:30:00.000Z', '30min'],
      ['exactly 1 hour', '2026-03-10T12:00:00.000Z', '2026-03-10T13:00:00.000Z', '1h'],
      ['hours and minutes', '2026-03-10T12:00:00.000Z', '2026-03-10T14:30:00.000Z', '2h 30min'],
      ['exactly 1 day', '2026-03-10T12:00:00.000Z', '2026-03-11T12:00:00.000Z', '1d'],
      ['days, hours and minutes', '2026-03-10T12:00:00.000Z', '2026-03-12T14:30:00.000Z', '2d 2h 30min'],
      ['an empty interval', '2026-03-10T12:00:00.000Z', '2026-03-10T12:00:00.000Z', '0min'],
    ])('should show %s as %s', (_label, start, end, expected) => {
      const { durationLabel } = formatBlockedTimeRow(
        makeBlockedTime(start, end),
        SAO_PAULO,
      );

      expect(durationLabel).toBe(expected);
    });

    it('should not drop the day when the block crosses local midnight', () => {
      // 22:00 (dia 10) até 02:00 (dia 11) no horário local de São Paulo.
      const { durationLabel } = formatBlockedTimeRow(
        makeBlockedTime('2026-03-11T01:00:00.000Z', '2026-03-11T05:00:00.000Z'),
        SAO_PAULO,
      );

      expect(durationLabel).toBe('4h');
    });
  });
});
