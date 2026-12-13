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
import { PageHero } from '../../components/page-hero/page-hero';
import { Pager, pageSlice } from '../../components/pager/pager';
import { WatchlistForm } from '../../components/watchlist-form/watchlist-form';
import {
  WATCHLIST_HEADING_ID,
  WatchlistList,
  watchToggleId,
} from '../../components/watchlist-list/watchlist-list';
import { WATCH_PLANS, WatchItem, WatchPlan } from '../../models/watch-item.model';
import { WatchlistService } from '../../services/watchlist.service';

type LoadState = 'loading' | 'ready' | 'error';
type PlanFilter = 'all' | WatchPlan;

interface PlanChip {
  value: PlanFilter;
  labelKey: string;
  count: number;
}

export function matchesWatchQuery(item: WatchItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  const haystack = [item.company, item.location, item.note].join(' ').toLowerCase();
  return !needle || haystack.includes(needle);
}

export function byPlanThenCompany(first: WatchItem, second: WatchItem): number {
  const rank = (item: WatchItem) => (item.plan === 'apply' ? 0 : 1);
  return (
    rank(first) - rank(second) ||
    first.company.localeCompare(second.company, undefined, { sensitivity: 'base' })
  );
}

@Component({
  selector: 'app-watchlist',
  imports: [PageHero, WatchlistForm, WatchlistList, Pager, TranslatePipe],
  templateUrl: './watchlist.html',
  styleUrl: './watchlist.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Watchlist implements OnInit {
  private readonly watchlist = inject(WatchlistService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly count = viewChild<ElementRef<HTMLElement>>('count');
  private formTrigger: HTMLElement | null = null;

  readonly loadState = signal<LoadState>(this.watchlist.isLoaded() ? 'ready' : 'loading');
  readonly headingId = WATCHLIST_HEADING_ID;
  readonly adding = signal(false);
  readonly query = signal('');
  readonly plan = signal<PlanFilter>('all');
  readonly items = this.watchlist.watchItems;

  readonly filteredItems = computed(() =>
    this.items()
      .filter((item) => this.plan() === 'all' || item.plan === this.plan())
      .filter((item) => matchesWatchQuery(item, this.query()))
      .sort(byPlanThenCompany),
  );
  readonly page = linkedSignal({ source: () => [this.query(), this.plan()], computation: () => 1 });
  readonly pageItems = computed(() => pageSlice(this.filteredItems(), this.page()));

  readonly chips = computed<PlanChip[]>(() => [
    { value: 'all', labelKey: 'watchlist.allCompanies', count: this.items().length },
    ...WATCH_PLANS.map((plan) => ({
      value: plan,
      labelKey: `plan.${plan}`,
      count: this.items().filter((item) => item.plan === plan).length,
    })),
  ]);

  async ngOnInit(): Promise<void> {
    if (this.loadState() !== 'ready') {
      await this.load();
    }
    if (this.loadState() === 'ready' && this.route.snapshot.queryParamMap.has('add')) {
      this.openForm();
    }
  }

  search(event: Event): void {
    this.query.set(event.target instanceof HTMLInputElement ? event.target.value : '');
  }

  openForm(event?: Event): void {
    this.formTrigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.adding.set(true);
    afterNextRender(() => this.focusForm(), { injector: this.injector });
  }

  formSaved(item: WatchItem): void {
    this.adding.set(false);
    this.focusAfterRender(() => this.document.getElementById(watchToggleId(item.id)));
  }

  formCancelled(): void {
    this.adding.set(false);
    const trigger = this.formTrigger;
    this.focusAfterRender(() => trigger ?? this.document.getElementById(WATCHLIST_HEADING_ID));
  }

  goToPage(page: number): void {
    this.page.set(page);
    afterNextRender(() => this.count()?.nativeElement.scrollIntoView({ block: 'start' }), {
      injector: this.injector,
    });
  }

  private async load(): Promise<void> {
    try {
      await this.watchlist.load();
      this.loadState.set('ready');
    } catch {
      this.loadState.set('error');
    }
  }

  private focusForm(): void {
    const form = this.document.querySelector<HTMLElement>('#watch-add-panel .form-panel');
    form?.scrollIntoView({ block: 'start' });
    form?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
  }

  private focusAfterRender(target: () => HTMLElement | null): void {
    afterNextRender(() => target()?.focus(), { injector: this.injector });
  }
}
