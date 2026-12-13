import { Application, ApplicationStatus } from '../models/application.model';
import { countByStatus } from './application-stats';

export type StageKey = 'notApplied' | 'awaiting' | 'interview' | 'offer' | 'rejected';

export interface StagePart {
  status: ApplicationStatus;
  count: number;
}

export interface StatusStage {
  key: StageKey;
  count: number;
  share: number;
  parts: StagePart[];
}

export const STATUS_STAGES: readonly { key: StageKey; statuses: readonly ApplicationStatus[] }[] = [
  { key: 'notApplied', statuses: ['not_applied'] },
  { key: 'awaiting', statuses: ['awaiting_response'] },
  { key: 'interview', statuses: ['intro_call_scheduled', 'further_interview'] },
  { key: 'offer', statuses: ['offer'] },
  { key: 'rejected', statuses: ['rejected_after_application', 'rejected_after_interview'] },
];

export function statusStages(applications: readonly Application[]): StatusStage[] {
  const counts = countByStatus(applications);
  const stages = STATUS_STAGES.map(({ key, statuses }) => {
    const parts = statuses.map((status) => ({ status, count: counts[status] }));
    return { key, parts, count: parts.reduce((sum, part) => sum + part.count, 0) };
  });
  const largest = Math.max(1, ...stages.map((stage) => stage.count));
  return stages.map((stage) => ({ ...stage, share: stage.count / largest }));
}
