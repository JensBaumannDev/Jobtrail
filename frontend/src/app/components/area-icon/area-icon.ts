import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type Area = 'dashboard' | 'applications' | 'watchlist' | 'pdf';

@Component({
  selector: 'app-area-icon',
  templateUrl: './area-icon.html',
  styleUrl: './area-icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'hostClass()' },
})
export class AreaIcon {
  readonly area = input.required<Area>();
  readonly size = input<'large' | 'small'>('large');

  protected readonly hostClass = computed(
    () => `area area--${this.area()} area-icon--${this.size()}`,
  );
}
