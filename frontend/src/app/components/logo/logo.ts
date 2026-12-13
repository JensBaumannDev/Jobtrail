import { ChangeDetectionStrategy, Component } from '@angular/core';

let nextLogoId = 0;

@Component({
  selector: 'app-logo',
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  protected readonly gradientId = `logo-gradient-${nextLogoId++}`;
}
