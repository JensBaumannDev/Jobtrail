import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export const PAGE_SIZE = 10;

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export function pageSlice<T>(items: readonly T[], page: number): T[] {
  const current = Math.min(Math.max(page, 1), pageCount(items.length));
  return items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
}

@Component({
  selector: 'app-pager',
  imports: [TranslatePipe],
  templateUrl: './pager.html',
  styleUrl: './pager.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pager {
  readonly total = input.required<number>();
  readonly label = input.required<string>();
  readonly page = model(1);

  protected readonly pages = computed(() =>
    Array.from({ length: pageCount(this.total()) }, (_, index) => index + 1),
  );
  protected readonly current = computed(() => Math.min(this.page(), this.pages().length));
  protected readonly from = computed(() => (this.current() - 1) * PAGE_SIZE + 1);
  protected readonly to = computed(() => Math.min(this.current() * PAGE_SIZE, this.total()));

  protected go(page: number): void {
    if (page >= 1 && page <= this.pages().length) {
      this.page.set(page);
    }
  }
}
