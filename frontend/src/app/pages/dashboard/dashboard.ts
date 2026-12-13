import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApplicationSummary } from '../../components/application-summary/application-summary';
import { AreaIcon } from '../../components/area-icon/area-icon';
import { PageHero } from '../../components/page-hero/page-hero';
import { StatusDistribution } from '../../components/status-distribution/status-distribution';
import { StatusPill } from '../../components/status-pill/status-pill';
import { isFollowUpDue, isSent, summarize } from '../../core/application-stats';
import { parseIsoDate, todayIso } from '../../core/dates';
import { nextStepTiming, upcomingApplications } from '../../core/next-step';
import { Application } from '../../models/application.model';
import { ApplicationService } from '../../services/application.service';
import { LanguageService } from '../../services/language.service';
import { WatchlistService } from '../../services/watchlist.service';
import { countKey } from '../../core/count-key';

type LoadState = 'loading' | 'ready' | 'error';

interface UpcomingCard {
  application: Application;
  timingKey: string;
  date: string;
  due: boolean;
}

const UPCOMING_LIMIT = 4;

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    TranslatePipe,
    PageHero,
    AreaIcon,
    StatusPill,
    ApplicationSummary,
    StatusDistribution,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnInit {
  private readonly applicationService = inject(ApplicationService);
  private readonly watchlist = inject(WatchlistService);
  private readonly language = inject(LanguageService);

  protected readonly today = todayIso();
  protected readonly countKey = countKey;
  protected readonly loadState = signal<LoadState>(this.isLoaded() ? 'ready' : 'loading');
  protected readonly applications = this.applicationService.applications;
  protected readonly watchItems = this.watchlist.watchItems;
  protected readonly summary = computed(() => summarize(this.applications(), this.today));
  protected readonly sentCount = computed(() => this.applications().filter(isSent).length);
  protected readonly plannedCount = computed(
    () => this.watchItems().filter((item) => item.plan === 'apply').length,
  );
  protected readonly upcomingKey = computed(() =>
    countKey('dashboard.leadUpcoming', this.summary().upcoming),
  );
  protected readonly followUpKey = computed(() =>
    countKey('dashboard.leadFollowUp', this.summary().followUpDue),
  );

  private readonly locale = computed(() => (this.language.current() === 'en' ? 'en-GB' : 'de-DE'));

  protected readonly todayLabel = computed(() =>
    new Intl.DateTimeFormat(this.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(parseIsoDate(this.today)),
  );

  protected readonly upcoming = computed<UpcomingCard[]>(() =>
    upcomingApplications(this.applications(), this.today, UPCOMING_LIMIT).map((application) =>
      this.toCard(application),
    ),
  );

  async ngOnInit(): Promise<void> {
    if (this.isLoaded()) {
      return;
    }
    try {
      await Promise.all([this.applicationService.load(), this.watchlist.load()]);
      this.loadState.set('ready');
    } catch {
      this.loadState.set('error');
    }
  }

  private isLoaded(): boolean {
    return this.applicationService.isLoaded() && this.watchlist.isLoaded();
  }

  private toCard(application: Application): UpcomingCard {
    const timing = nextStepTiming(application, this.today);
    const followUp = isFollowUpDue(application, this.today);
    if (followUp && (!timing || timing.date > this.today)) {
      return { application, timingKey: 'dashboard.followUpDue', date: '', due: true };
    }
    const kind = timing?.kind ?? 'today';
    const date = timing ? this.formatDate(timing.date) : '';
    return { application, timingKey: `list.date.${kind}`, date, due: kind === 'overdue' };
  }

  private formatDate(value: string): string {
    const format = new Intl.DateTimeFormat(this.locale(), {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    });
    return format.format(parseIsoDate(value));
  }
}
