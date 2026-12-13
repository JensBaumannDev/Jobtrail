import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { loginErrorKey } from '../../core/login-errors';
import { AuthService } from '../../services/auth.service';
import { SessionService } from '../../services/session.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  protected readonly year = new Date().getFullYear();
  protected readonly isAuthenticated = this.auth.isAuthenticated;
  protected readonly busy = signal(false);

  protected async loginAsGuest(): Promise<void> {
    await this.whileBusy(async () => {
      try {
        await this.auth.loginAsGuest();
        await this.router.navigate(['/']);
      } catch (error) {
        this.toasts.show(loginErrorKey(error, 'login.genericError', 'login.guestRateLimitError'));
      }
    });
  }

  protected async logout(): Promise<void> {
    await this.whileBusy(async () => {
      try {
        await this.session.logout();
      } catch {
        this.toasts.show('nav.logoutFailed');
      }
    });
  }

  private async whileBusy(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } finally {
      this.busy.set(false);
    }
  }
}
