import { buildApplication } from './testing/application.factory';
import { statusStages } from './status-stages';

describe('statusStages', () => {
  it('returns five empty stages for no applications', () => {
    const stages = statusStages([]);
    expect(stages.map((stage) => [stage.key, stage.count, stage.share])).toEqual([
      ['notApplied', 0, 0],
      ['awaiting', 0, 0],
      ['interview', 0, 0],
      ['offer', 0, 0],
      ['rejected', 0, 0],
    ]);
  });

  it('groups interview and rejection statuses and keeps the parts', () => {
    const stages = statusStages([
      buildApplication({ status: 'intro_call_scheduled' }),
      buildApplication({ status: 'further_interview' }),
      buildApplication({ status: 'further_interview' }),
      buildApplication({ status: 'rejected_after_application' }),
    ]);
    const interview = stages.find((stage) => stage.key === 'interview');
    expect(interview?.count).toBe(3);
    expect(interview?.parts).toEqual([
      { status: 'intro_call_scheduled', count: 1 },
      { status: 'further_interview', count: 2 },
    ]);
  });

  it('measures each stage against the largest one', () => {
    const stages = statusStages([
      buildApplication({ status: 'offer' }),
      buildApplication({ status: 'awaiting_response' }),
      buildApplication({ status: 'awaiting_response' }),
    ]);
    expect(stages.find((stage) => stage.key === 'awaiting')?.share).toBe(1);
    expect(stages.find((stage) => stage.key === 'offer')?.share).toBe(0.5);
  });
});
