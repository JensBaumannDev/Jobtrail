import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import {
  ApplicationFilterState,
  StatusFilter,
  StatusFilterCounts,
} from '../../core/application-filters';
import { APPLICATION_STATUSES } from '../../models/application.model';

export const SEARCH_MAX_LENGTH = 120;

export interface ChipCounts {
  all: number;
  remote: number;
  followUp: number;
}

@Component({
  selector: 'app-application-filters',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './application-filters.html',
  styleUrl: './application-filters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationFilters {
  readonly filters = model.required<ApplicationFilterState>();
  readonly counts = input.required<StatusFilterCounts>();
  readonly chipCounts = input.required<ChipCounts>();

  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly searchMaxLength = SEARCH_MAX_LENGTH;
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly status = new FormControl<StatusFilter>('all', { nonNullable: true });

  constructor() {
    this.search.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((query) => this.filters.update((filters) => ({ ...filters, query })));
    this.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.filters.update((filters) => ({ ...filters, status })));
  }

  protected showAll(): void {
    this.filters.update((filters) => ({ ...filters, remoteOnly: false, followUpOnly: false }));
  }

  protected toggleRemote(): void {
    this.filters.update((filters) => ({ ...filters, remoteOnly: !filters.remoteOnly }));
  }

  protected toggleFollowUp(): void {
    this.filters.update((filters) => ({ ...filters, followUpOnly: !filters.followUpOnly }));
  }
}
