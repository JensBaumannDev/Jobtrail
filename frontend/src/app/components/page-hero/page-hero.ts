import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Area, AreaIcon } from '../area-icon/area-icon';

@Component({
  selector: 'app-page-hero',
  imports: [AreaIcon],
  templateUrl: './page-hero.html',
  styleUrl: './page-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHero {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly lead = input('');
  readonly area = input<Area | null>(null);
}
