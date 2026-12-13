import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import {
  ApplicationFilters,
  ChipCounts,
} from '../../components/application-filters/application-filters';
import { ApplicationForm } from '../../components/application-form/application-form';
import {
  ApplicationList,
  applicationToggleId,
} from '../../components/application-list/application-list';
import { PageHero } from '../../components/page-hero/page-hero';
import { Pager, pageSlice } from '../../components/pager/pager';
import {
  ApplicationFilterState,
  INITIAL_FILTERS,
  countForStatusFilter,
  filterApplications,
} from '../../core/application-filters';
import { SortState, UNSORTED, sortApplications } from '../../core/application-sort';
import { isFollowUpDue } from '../../core/application-stats';
import { todayIso } from '../../core/dates';
import { Application } from '../../models/application.model';
import { ApplicationService } from '../../services/application.service';
import { ToastService } from '../../services/toast.service';

type LoadState = 'loading' | 'ready' | 'error';

interface SortOption {
  value: string;
  labelKey: string;
  sort: SortState;
}

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'next', labelKey: 'list.sortDefault', sort: UNSORTED },
  {
    value: 'newest',
    labelKey: 'list.sortNewest',
    sort: { key: 'applied', direction: 'descending' },
  },
  {
    value: 'oldest',
    labelKey: 'list.sortOldest',
    sort: { key: 'applied', direction: 'ascending' },
  },
  {
    value: 'company',
    labelKey: 'list.sortCompany',
    sort: { key: 'company', direction: 'ascending' },
  },
  { value: 'status', labelKey: 'list.sortStatus', sort: { key: 'status', direction: 'ascending' } },
];

@Component({
  selector: 'app-applications',
  imports: [TranslatePipe, PageHero, ApplicationFilters, ApplicationList, ApplicationForm, Pager],
  templateUrl: './applications.html',
  styleUrl: './applications.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Applications implements OnInit {
  private readonly applicationService = inject(ApplicationService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly listTitle = viewChild<ElementRef<HTMLElement>>('listTitle');
  private readonly count = viewChild<ElementRef<HTMLElement>>('count');
  private readonly addPanel = viewChild<ElementRef<HTMLElement>>('addPanel');
  private formTrigger: HTMLElement | null = null;

  protected readonly today = todayIso();
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly loadState = signal<LoadState>(
    this.applicationService.isLoaded() ? 'ready' : 'loading',
  );
  protected readonly filters = signal<ApplicationFilterState>(INITIAL_FILTERS);
  protected readonly sortValue = signal(SORT_OPTIONS[0].value);
  protected readonly formOpen = signal(false);

  protected readonly applications = this.applicationService.applications;
  protected readonly statusCounts = computed(() =>
    countForStatusFilter(this.applications(), this.filters(), this.today),
  );
  protected readonly chipCounts = computed<ChipCounts>(() => {
    const applications = this.applications();
    return {
      all: applications.length,
      remote: applications.filter((application) => application.work_mode === 'remote').length,
      followUp: applications.filter((application) => isFollowUpDue(application, this.today)).length,
    };
  });
  protected readonly sortedApplications = computed(() => {
    const option =
      SORT_OPTIONS.find((candidate) => candidate.value === this.sortValue()) ?? SORT_OPTIONS[0];
    const filtered = filterApplications(this.applications(), this.filters(), this.today);
    return sortApplications(filtered, option.sort, this.today);
  });
  protected readonly page = linkedSignal({
    source: () => [this.filters(), this.sortValue()],
    computation: () => 1,
  });
  protected readonly pageApplications = computed(() =>
    pageSlice(this.sortedApplications(), this.page()),
  );

  async ngOnInit(): Promise<void> {
    if (!this.applicationService.isLoaded()) {
      await this.load();
    }
    if (this.loadState() === 'ready' && this.route.snapshot.queryParamMap.has('add')) {
      this.openForm();
    }
  }

  protected chooseSort(event: Event): void {
    const value = event.target instanceof HTMLSelectElement ? event.target.value : '';
    this.sortValue.set(
      SORT_OPTIONS.some((option) => option.value === value) ? value : SORT_OPTIONS[0].value,
    );
  }

  protected goToPage(page: number): void {
    this.page.set(page);
    afterNextRender(() => this.count()?.nativeElement.scrollIntoView({ block: 'start' }), {
      injector: this.injector,
    });
  }

  protected openForm(event?: Event): void {
    this.formTrigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.formOpen.set(true);
    afterNextRender(() => this.focusFirstField(), { injector: this.injector });
  }

  protected formSaved(application: Application): void {
    this.formOpen.set(false);
    this.toast.show('applications.created', { company: application.company });
    this.focusAfterRender(() => this.document.getElementById(applicationToggleId(application.id)));
  }

  protected formCancelled(): void {
    this.formOpen.set(false);
    const trigger = this.formTrigger;
    this.focusAfterRender(() => trigger ?? this.listTitle()?.nativeElement ?? null);
  }

  protected deleteApplication(application: Application): void {
    const nextAction = this.neighbourToggle(application.id);
    this.applicationService.deleteWithUndo(application, () =>
      this.focusAfterRender(() =>
        this.document.getElementById(applicationToggleId(application.id)),
      ),
    );
    this.focusAfterRender(() => nextAction ?? this.listTitle()?.nativeElement ?? null);
  }

  private async load(): Promise<void> {
    try {
      await this.applicationService.load();
      this.loadState.set('ready');
    } catch {
      this.loadState.set('error');
    }
  }

  private neighbourToggle(id: number): HTMLElement | null {
    const row = this.document.getElementById(applicationToggleId(id))?.closest('li');
    const neighbour = row?.nextElementSibling ?? row?.previousElementSibling;
    return neighbour?.querySelector<HTMLElement>('.entry__toggle') ?? null;
  }

  private focusAfterRender(target: () => HTMLElement | null): void {
    afterNextRender(() => target()?.focus(), { injector: this.injector });
  }

  private focusFirstField(): void {
    const panel = this.addPanel()?.nativeElement;
    const form = panel?.querySelector<HTMLElement>('.form-panel');
    form?.scrollIntoView({
      behavior: this.prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
    panel?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
  }

  private prefersReducedMotion(): boolean {
    return (
      this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false
    );
  }
}
