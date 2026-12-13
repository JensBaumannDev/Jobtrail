import { Application } from '../models/application.model';
import { daysUntilNextStep, isFollowUpDue } from './application-stats';

export type TimingKind = 'overdue' | 'today' | 'tomorrow' | 'soon' | 'later';

export interface NextStepTiming {
  kind: TimingKind;
  date: string;
}

export const SOON_WITHIN_DAYS = 7;

export function nextStepTiming(application: Application, today: string): NextStepTiming | null {
  const days = daysUntilNextStep(application, today);
  if (days === null || !application.next_step_on) {
    return null;
  }
  return { kind: timingKind(days), date: application.next_step_on };
}

export function timingKind(days: number): TimingKind {
  if (days < 0) {
    return 'overdue';
  }
  if (days <= 1) {
    return days === 0 ? 'today' : 'tomorrow';
  }
  return days <= SOON_WITHIN_DAYS ? 'soon' : 'later';
}

export function upcomingApplications(
  applications: readonly Application[],
  today: string,
  limit: number,
): Application[] {
  return applications
    .filter(
      (application) => nextStepTiming(application, today) || isFollowUpDue(application, today),
    )
    .map((application) => ({ application, date: dueDate(application, today) }))
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(0, limit)
    .map(({ application }) => application);
}

function dueDate(application: Application, today: string): string {
  const timing = nextStepTiming(application, today);
  if (isFollowUpDue(application, today) && (!timing || timing.date > today)) {
    return today;
  }
  return timing?.date ?? today;
}
