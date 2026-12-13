import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { buildApplication } from '../../core/testing/application.factory';
import { Application } from '../../models/application.model';
import { StatusDistribution } from './status-distribution';

function setup(applications: Application[]) {
  TestBed.configureTestingModule({
    imports: [StatusDistribution],
    providers: [provideTranslateService()],
  });
  const fixture = TestBed.createComponent(StatusDistribution);
  fixture.componentRef.setInput('applications', applications);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function texts(element: HTMLElement, selector: string): string[] {
  return [...element.querySelectorAll(selector)].map((node) => node.textContent!.trim());
}

function fillWidths(element: HTMLElement): string[] {
  return [...element.querySelectorAll<HTMLElement>('.status-distribution__fill')].map(
    (fill) => fill.style.width,
  );
}

describe('StatusDistribution', () => {
  it('shows the four steps of the way in order', () => {
    const element = setup([]);
    expect(texts(element, '.status-distribution__label')).toEqual([
      'distribution.steps.notApplied',
      'distribution.steps.awaiting',
      'distribution.steps.interview',
      'distribution.steps.offer',
    ]);
  });

  it('counts the applications of each step and groups both interview statuses', () => {
    const element = setup([
      buildApplication({ status: 'not_applied' }),
      buildApplication({ status: 'intro_call_scheduled' }),
      buildApplication({ status: 'further_interview' }),
      buildApplication({ status: 'offer' }),
    ]);
    expect(texts(element, '.status-distribution__count')).toEqual(['1', '0', '2', '1']);
  });

  it('measures each bar against the largest stage, rejections included', () => {
    const element = setup([
      buildApplication({ status: 'awaiting_response' }),
      buildApplication({ status: 'rejected_after_application' }),
      buildApplication({ status: 'rejected_after_interview' }),
    ]);
    expect(fillWidths(element)).toEqual(['0%', '50%', '0%', '0%']);
  });

  it('greys out steps without applications', () => {
    const element = setup([buildApplication({ status: 'offer' })]);
    const cards = element.querySelectorAll('.status-distribution__card');
    expect(cards[0].classList).toContain('status-distribution__card--empty');
    expect(cards[3].classList).not.toContain('status-distribution__card--empty');
  });

  it('shows rejections apart with their parts', () => {
    const element = setup([
      buildApplication({ status: 'rejected_after_application' }),
      buildApplication({ status: 'rejected_after_interview' }),
    ]);
    const rejected = element.querySelector('.status-distribution__rejected')!;
    expect(
      rejected.querySelector('.status-distribution__rejected-count')?.textContent?.trim(),
    ).toBe('distribution.rejected.many');
    const parts = rejected.querySelector('.status-distribution__parts')?.textContent ?? '';
    expect(parts).toContain('stageParts.rejected_after_application');
    expect(parts).toContain('stageParts.rejected_after_interview');
  });

  it('uses the singular for exactly one rejection', () => {
    const element = setup([buildApplication({ status: 'rejected_after_interview' })]);
    expect(texts(element, '.status-distribution__rejected-count')).toEqual([
      'distribution.rejected.one',
    ]);
  });

  it('says there are no rejections and shows no parts', () => {
    const element = setup([buildApplication({ status: 'offer' })]);
    expect(texts(element, '.status-distribution__rejected-count')).toEqual([
      'distribution.rejected.zero',
    ]);
    expect(element.querySelector('.status-distribution__parts')).toBeNull();
  });

  it('keeps the steps as an ordered list and hides the bars from screen readers', () => {
    const element = setup([buildApplication()]);
    expect(element.querySelectorAll('ol.status-distribution__flow > li').length).toBe(4);
    const decorations = element.querySelectorAll('.status-distribution__track');
    decorations.forEach((node) => expect(node.getAttribute('aria-hidden')).toBe('true'));
  });
});
