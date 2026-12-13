import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { SessionService } from '../../services/session.service';
import { ToastService } from '../../services/toast.service';
import { Footer } from './footer';

function createFakes(authenticated: boolean) {
  return {
    auth: {
      isAuthenticated: signal(authenticated),
      loginAsGuest: vi.fn().mockResolvedValue(undefined),
    },
    session: { logout: vi.fn().mockResolvedValue(undefined) },
    toasts: { show: vi.fn() },
  };
}

function setup(authenticated: boolean) {
  const fakes = createFakes(authenticated);
  TestBed.configureTestingModule({
    imports: [Footer],
    providers: [
      provideRouter([]),
      provideTranslateService(),
      { provide: AuthService, useValue: fakes.auth },
      { provide: SessionService, useValue: fakes.session },
      { provide: ToastService, useValue: fakes.toasts },
    ],
  });
  const fixture = TestBed.createComponent(Footer);
  fixture.detectChanges();
  return { fixture, ...fakes };
}

function headings(element: HTMLElement): string[] {
  return [...element.querySelectorAll('.footer__heading')].map((heading) =>
    heading.textContent!.trim(),
  );
}

function linkTexts(element: HTMLElement): string[] {
  return [...element.querySelectorAll('.footer__link')].map((link) => link.textContent!.trim());
}

function clickButton(element: HTMLElement, text: string): void {
  const buttons = [...element.querySelectorAll<HTMLButtonElement>('button.footer__link')];
  buttons.find((button) => button.textContent!.trim() === text)!.click();
}

describe('Footer', () => {
  it('shows areas, account and about columns when logged in', () => {
    const { fixture } = setup(true);
    expect(headings(fixture.nativeElement)).toEqual([
      'footer.areas',
      'footer.account',
      'footer.about',
    ]);
  });

  it('shows account and about columns when logged out', () => {
    const { fixture } = setup(false);
    expect(headings(fixture.nativeElement)).toEqual(['footer.account', 'footer.about']);
  });

  it('offers login and the guest demo when logged out', () => {
    const { fixture } = setup(false);
    const links = linkTexts(fixture.nativeElement);
    expect(links).toContain('nav.login');
    expect(links).toContain('login.guestButton');
    expect(links).not.toContain('nav.logout');
  });

  it('offers logout instead of login when logged in', () => {
    const { fixture } = setup(true);
    const links = linkTexts(fixture.nativeElement);
    expect(links).toContain('nav.logout');
    expect(links).not.toContain('nav.login');
    expect(links).not.toContain('login.guestButton');
  });

  it('starts the guest demo and opens the dashboard', async () => {
    const { fixture, auth } = setup(false);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    clickButton(fixture.nativeElement, 'login.guestButton');
    await fixture.whenStable();
    expect(auth.loginAsGuest).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('shows the rate limit message when too many guests were started', async () => {
    const { fixture, auth, toasts } = setup(false);
    auth.loginAsGuest.mockRejectedValue(new HttpErrorResponse({ status: 429 }));
    clickButton(fixture.nativeElement, 'login.guestButton');
    await fixture.whenStable();
    expect(toasts.show).toHaveBeenCalledWith('login.guestRateLimitError');
  });

  it('shows a general message when the guest demo fails', async () => {
    const { fixture, auth, toasts } = setup(false);
    auth.loginAsGuest.mockRejectedValue(new Error('offline'));
    clickButton(fixture.nativeElement, 'login.guestButton');
    await fixture.whenStable();
    expect(toasts.show).toHaveBeenCalledWith('login.genericError');
  });

  it('logs out through the session', async () => {
    const { fixture, session, toasts } = setup(true);
    clickButton(fixture.nativeElement, 'nav.logout');
    await fixture.whenStable();
    expect(session.logout).toHaveBeenCalledOnce();
    expect(toasts.show).not.toHaveBeenCalled();
  });

  it('shows a message when logout fails', async () => {
    const { fixture, session, toasts } = setup(true);
    session.logout.mockRejectedValue(new Error('offline'));
    clickButton(fixture.nativeElement, 'nav.logout');
    await fixture.whenStable();
    expect(toasts.show).toHaveBeenCalledWith('nav.logoutFailed');
  });

  it('disables the account buttons while an action runs', async () => {
    const { fixture, auth } = setup(false);
    auth.loginAsGuest.mockReturnValue(new Promise(() => undefined));
    clickButton(fixture.nativeElement, 'login.guestButton');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button.footer__link') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });
});
