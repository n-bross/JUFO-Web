import { describe, expect, it } from 'vitest';
import { berlinNow, canRegister, events, formatDate, getUpcomingEvents, withAvailability, type JufoEvent } from './events';

const event: JufoEvent = {
  ...events[0],
  date: '2026-06-10',
  time: '18:00',
  registrationOpen: true,
  spots: 20,
  spotsLeft: 5,
};

describe('event dates', () => {
  it('formats date-only strings without shifting the day', () => {
    expect(formatDate('2026-06-10')).toBe('10. Juni 2026');
  });

  it('uses Grafing wall-clock time (CEST in summer)', () => {
    expect(berlinNow(new Date('2026-06-10T15:59:00Z'))).toBe('2026-06-10T17:59');
  });
});

describe('canRegister', () => {
  it('is open before the event starts', () => {
    expect(canRegister(event, new Date('2026-06-10T15:59:00Z'))).toBe(true);
  });

  it('closes when the event starts', () => {
    expect(canRegister(event, new Date('2026-06-10T16:00:00Z'))).toBe(false);
  });

  it('honours an explicit deadline', () => {
    expect(canRegister({ ...event, registrationDeadline: '2026-06-01T23:59' }, new Date('2026-06-05T10:00:00Z'))).toBe(false);
  });

  it('closes when no places are left', () => {
    expect(canRegister({ ...event, spotsLeft: 0 }, new Date('2026-06-01T10:00:00Z'))).toBe(false);
  });

  it('respects the editorial switch', () => {
    expect(canRegister({ ...event, registrationOpen: false }, new Date('2026-06-01T10:00:00Z'))).toBe(false);
  });
});

describe('getUpcomingEvents', () => {
  it('drops past events and sorts chronologically', () => {
    const list = [
      { ...event, id: 'late', date: '2026-12-20' },
      { ...event, id: 'past', date: '2026-06-01' },
      { ...event, id: 'soon', date: '2026-12-01' },
    ];
    expect(getUpcomingEvents(list, new Date('2026-11-29T12:00:00Z')).map((e) => e.id)).toEqual(['soon', 'late']);
  });
});

describe('withAvailability', () => {
  it('prefers live server data', () => {
    const merged = withAvailability(event, { capacity: 20, confirmed: 20, spotsLeft: 0, registrationOpen: false });
    expect(merged.spotsLeft).toBe(0);
    expect(merged.registrationOpen).toBe(false);
  });

  it('falls back to static counts', () => {
    expect(withAvailability({ ...event, spotsLeft: undefined, confirmedRegistrations: 12 }).spotsLeft).toBe(8);
  });
});
