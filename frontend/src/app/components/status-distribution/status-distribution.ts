import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { countKey } from '../../core/count-key';
import { statusStages } from '../../core/status-stages';
import { Application } from '../../models/application.model';

@Component({
  selector: 'app-status-distribution',
  imports: [TranslatePipe],
  templateUrl: './status-distribution.html',
  styleUrl: './status-distribution.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusDistribution {
  readonly applications = input.required<readonly Application[]>();

  protected readonly countKey = countKey;
  private readonly stages = computed(() => statusStages(this.applications()));

  protected readonly flowStages = computed(() =>
    this.stages().filter((stage) => stage.key !== 'rejected'),
  );
  protected readonly rejected = computed(() =>
    this.stages().find((stage) => stage.key === 'rejected'),
  );
}
