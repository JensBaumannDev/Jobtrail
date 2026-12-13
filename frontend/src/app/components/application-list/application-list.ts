import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { isFollowUpDue } from '../../core/application-stats';
import { daysBetween, parseIsoDate } from '../../core/dates';
import { nextStepTiming } from '../../core/next-step';
import {
  APPLICATION_STATUSES,
  Application,
  ApplicationStatus,
} from '../../models/application.model';
import { ApplicationService } from '../../services/application.service';
import { LanguageService } from '../../services/language.service';
import { ToastService } from '../../services/toast.service';
import { ApplicationDetails } from '../application-details/application-details';
import { ApplicationForm } from '../application-form/application-form';
import { statusModifier } from '../status-pill/status-pill';

interface ApplicationRow {
  application: Application;
  initial: string;
  whenKey: string;
  whenParams: Record<string, string | number>;
  due: boolean;
  statusModifier: string;
}

export function applicationToggleId(id: number): string {
  return `application-toggle-${id}`;
}

@Component({
  selector: 'app-application-list',
  imports: [TranslatePipe, ApplicationForm, ApplicationDetails],
  templateUrl: './application-list.html',
  styleUrls: ['./application-list.scss', './application-list-status.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationList {
  private readonly applicationService = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  readonly applications = input.required<readonly Application[]>();
  readonly today = input.required<string>();
  readonly deleteRequested = output<Application>();

  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly statusModifier = statusModifier;
  protected readonly toggleId = applicationToggleId;
  protected readonly expandedIds = signal<ReadonlySet<number>>(new Set());
  protected readonly editingId = signal<number | null>(null);

  private readonly formats = computed(() => {
    const locale = this.language.current() === 'en' ? 'en-GB' : 'de-DE';
    return {
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit' }),
      short: new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }),
    };
  });

  protected readonly rows = computed<ApplicationRow[]>(() =>
    this.applications().map((application) => this.toRow(application)),
  );

  protected toggleFromHead(event: Event, id: number): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest('.application-list__state')) {
      this.toggleDetails(id);
    }
  }

  protected toggleDetails(id: number): void {
    this.expandedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  protected startEdit(application: Application): void {
    this.editingId.set(application.id);
    this.focusAfterRender(`#application-edit-panel-${application.id}`, 'input, select, textarea');
  }

  protected finishEdit(application: Application): void {
    this.editingId.set(null);
    this.toast.show('list.saved', { company: application.company });
    this.focusAfterRender(`#application-edit-${application.id}`);
  }

  protected cancelEdit(application: Application): void {
    this.editingId.set(null);
    this.focusAfterRender(`#application-edit-${application.id}`);
  }

  protected async changeStatus(application: Application, event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const status = APPLICATION_STATUSES.find((candidate) => candidate === select.value);
    if (!status || status === application.status) {
      return;
    }
    try {
      await this.applicationService.update(application.id, { status });
      this.announceStatus(application, status);
    } catch {
      select.value = application.status;
      this.toast.show('common.saveError');
    }
  }

  protected requestDelete(application: Application): void {
    this.editingId.update((id) => (id === application.id ? null : id));
    this.deleteRequested.emit(application);
  }

  private announceStatus(application: Application, status: ApplicationStatus): void {
    this.toast.show('list.statusChanged', {
      company: application.company,
      status: this.translate.instant(`status.${status}`),
    });
  }

  private toRow(application: Application): ApplicationRow {
    return {
      application,
      initial: application.company.trim().charAt(0).toUpperCase(),
      ...this.when(application),
      statusModifier: statusModifier(application.status),
    };
  }

  private when(application: Application): Pick<ApplicationRow, 'whenKey' | 'whenParams' | 'due'> {
    const timing = nextStepTiming(application, this.today());
    if (timing) {
      const date = this.formats().weekday.format(parseIsoDate(timing.date));
      return {
        whenKey: `list.date.${timing.kind}`,
        whenParams: { date },
        due: timing.kind === 'overdue',
      };
    }
    if (isFollowUpDue(application, this.today())) {
      return { whenKey: 'list.followUpDue', whenParams: {}, due: true };
    }
    return { ...this.applied(application.applied_on), due: false };
  }

  private applied(appliedOn: string | null): Pick<ApplicationRow, 'whenKey' | 'whenParams'> {
    if (!appliedOn) {
      return { whenKey: 'list.notApplied', whenParams: {} };
    }
    const days = daysBetween(appliedOn, this.today());
    const date = this.formats().short.format(parseIsoDate(appliedOn));
    return { whenKey: this.appliedKey(days), whenParams: { date, days } };
  }

  private appliedKey(days: number): string {
    if (days < 0) {
      return 'list.appliedPlanned';
    }
    if (days <= 1) {
      return days === 1 ? 'list.appliedOneDay' : 'list.appliedToday';
    }
    return 'list.appliedDays';
  }

  private focusAfterRender(selector: string, innerSelector?: string): void {
    afterNextRender(
      () => {
        const element = this.document.querySelector<HTMLElement>(selector);
        const target = innerSelector ? element?.querySelector<HTMLElement>(innerSelector) : element;
        target?.focus();
      },
      { injector: this.injector },
    );
  }
}
