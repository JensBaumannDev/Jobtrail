import { TestBed } from '@angular/core/testing';
import { Area, AreaIcon } from './area-icon';

function render(area: Area, size?: 'large' | 'small'): HTMLElement {
  const fixture = TestBed.createComponent(AreaIcon);
  fixture.componentRef.setInput('area', area);
  if (size) {
    fixture.componentRef.setInput('size', size);
  }
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('AreaIcon', () => {
  it('is hidden from assistive technology', () => {
    expect(render('dashboard').getAttribute('aria-hidden')).toBe('true');
  });

  it.each<Area>(['dashboard', 'applications', 'watchlist', 'pdf'])(
    'draws an icon for %s',
    (area) => {
      const element = render(area);
      expect(element.classList).toContain(`area--${area}`);
      expect(element.querySelector('svg')?.children.length).toBeGreaterThan(0);
    },
  );

  it('uses the large size by default and the small one on request', () => {
    expect(render('pdf').classList).toContain('area-icon--large');
    expect(render('pdf', 'small').classList).toContain('area-icon--small');
  });
});
