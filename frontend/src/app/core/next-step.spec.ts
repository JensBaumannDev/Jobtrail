import { buildApplication } from './testing/application.factory';
import { nextStepTiming, timingKind, upcomingApplications } from './next-step';

const today = '2026-12-13';

describe('timingKind', () => {
  it.each([
    [-1, 'overdue'],
    [0, 'today'],
    [1, 'tomorrow'],
    [7, 'soon'],
    [8, 'later'],
  ])('turns %i days into %s', (days, kind) => {
    expect(timingKind(days)).toBe(kind);
  });
});

describe('nextStepTiming', () => {
  it('returns nothing without a date', () => {
    expect(nextStepTiming(buildApplication(), today)).toBeNull();
  });

  it('ignores the date of a closed application', () => {
    const closed = buildApplication({
      status: 'rejected_after_interview',
      next_step_on: '2026-12-14',
    });
    expect(nextStepTiming(closed, today)).toBeNull();
  });

  it('returns the kind and the date', () => {
    const open = buildApplication({ status: 'offer', next_step_on: '2026-12-14' });
    expect(nextStepTiming(open, today)).toEqual({ kind: 'tomorrow', date: '2026-12-14' });
  });
});

describe('upcomingApplications', () => {
  const later = buildApplication({ id: 1, status: 'offer', next_step_on: '2026-12-30' });
  const tomorrow = buildApplication({
    id: 2,
    status: 'further_interview',
    next_step_on: '2026-12-14',
  });
  const followUp = buildApplication({
    id: 3,
    status: 'awaiting_response',
    applied_on: '2026-11-20',
  });
  const overdue = buildApplication({ id: 4, status: 'not_applied', next_step_on: '2026-12-10' });
  const nothing = buildApplication({
    id: 5,
    status: 'awaiting_response',
    applied_on: '2026-12-10',
  });

  it('orders by date with due follow-ups counted as today', () => {
    const result = upcomingApplications([later, tomorrow, followUp, overdue, nothing], today, 4);
    expect(result.map((application) => application.id)).toEqual([4, 3, 2, 1]);
  });

  it('stops at the limit', () => {
    expect(upcomingApplications([later, tomorrow, followUp, overdue], today, 2)).toHaveLength(2);
  });

  it('returns an empty list when nothing is planned', () => {
    expect(upcomingApplications([nothing], today, 4)).toEqual([]);
  });
});
