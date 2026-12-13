import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { guestLimitKey } from '../../core/server-errors';
import { displayHost, safeHttpUrl } from '../../core/url';
import { WatchItem } from '../../models/watch-item.model';
import { ToastService } from '../../services/toast.service';
import { WatchlistService } from '../../services/watchlist.service';
import { WatchlistForm } from '../watchlist-form/watchlist-form';

export const WATCHLIST_HEADING_ID = 'watchlist-heading';

export function watchToggleId(id: number): string {
  return `watch-toggle-${id}`;
}

export function watchEditButtonId(id: number): string {
  return `watch-edit-${id}`;
}

@Component({
  selector: 'app-watchlist-list',
  imports: [RouterLink, TranslatePipe, WatchlistForm],
  templateUrl: './watchlist-list.html',
  styleUrl: './watchlist-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WatchlistList {
  private readonly watchlist = inject(WatchlistService);
  private readonly toast = inject(ToastService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  readonly items = input.required<readonly WatchItem[]>();
  readonly removed = output<number>();

  readonly expandedIds = signal<ReadonlySet<number>>(new Set());
  readonly editingId = signal<number | null>(null);
  readonly convertingId = signal<number | null>(null);
  readonly convertedCompany = signal('');

  readonly toggleId = watchToggleId;
  readonly editButtonId = watchEditButtonId;

  linkFor(url: string): string | null {
    return safeHttpUrl(url);
  }

  hostOf(url: string): string {
    return displayHost(url);
  }

  initial(item: WatchItem): string {
    return item.company.trim().charAt(0).toUpperCase();
  }

  toggle(id: number): void {
    this.expandedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  startEdit(item: WatchItem): void {
    this.editingId.set(item.id);
  }

  stopEdit(item: WatchItem): void {
    this.editingId.set(null);
    this.focusAfterRender(watchEditButtonId(item.id));
  }

  async convert(item: WatchItem): Promise<void> {
    this.convertingId.set(item.id);
    this.convertedCompany.set('');
    const focusTarget = this.neighborFocusId(item);
    const converted = await this.tryConvert(item);
    this.convertingId.set(null);
    this.focusAfterRender(converted ? focusTarget : watchToggleId(item.id));
  }

  remove(item: WatchItem): void {
    const focusTarget = this.neighborFocusId(item);
    this.editingId.update((id) => (id === item.id ? null : id));
    this.removed.emit(item.id);
    this.watchlist.deleteWithUndo(item, () => this.focusAfterRender(watchToggleId(item.id)));
    this.focusAfterRender(focusTarget);
  }

  private async tryConvert(item: WatchItem): Promise<boolean> {
    try {
      await this.watchlist.convert(item.id);
      this.removed.emit(item.id);
      this.convertedCompany.set(item.company);
      this.toast.show('watchlist.converted', { company: item.company });
      return true;
    } catch (error) {
      const limitKey = guestLimitKey(error, 'applications');
      this.toast.show(limitKey ?? 'watchlist.convertFailed', { company: item.company });
      return false;
    }
  }

  private neighborFocusId(item: WatchItem): string {
    const items = this.items();
    const index = items.findIndex((entry) => entry.id === item.id);
    const neighbor = items[index + 1] ?? items[index - 1];
    return neighbor && neighbor.id !== item.id ? watchToggleId(neighbor.id) : WATCHLIST_HEADING_ID;
  }

  private focusAfterRender(elementId: string): void {
    afterNextRender(
      () => {
        const target = this.document.getElementById(elementId);
        (target ?? this.document.getElementById(WATCHLIST_HEADING_ID))?.focus();
      },
      { injector: this.injector },
    );
  }
}
