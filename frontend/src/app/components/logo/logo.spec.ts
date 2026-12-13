import { TestBed } from '@angular/core/testing';
import { Logo } from './logo';

function renderLogo(): HTMLElement {
  const fixture = TestBed.createComponent(Logo);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Logo', () => {
  it('is hidden from assistive technology', () => {
    expect(renderLogo().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('fills the square with its own gradient', () => {
    const logo = renderLogo();
    const gradientId = logo.querySelector('linearGradient')?.id;
    expect(logo.querySelector('rect')?.getAttribute('fill')).toBe(`url(#${gradientId})`);
  });

  it('gives every logo a unique gradient id', () => {
    const first = renderLogo().querySelector('linearGradient')?.id;
    const second = renderLogo().querySelector('linearGradient')?.id;
    expect(first).not.toBe(second);
  });
});
