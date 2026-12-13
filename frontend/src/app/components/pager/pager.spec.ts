import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { PAGE_SIZE, Pager, pageCount, pageSlice } from './pager';

function render(total: number, page = 1) {
  TestBed.configureTestingModule({ imports: [Pager], providers: [provideTranslateService()] });
  const fixture = TestBed.createComponent(Pager);
  fixture.componentRef.setInput('total', total);
  fixture.componentRef.setInput('label', 'pages');
  fixture.componentRef.setInput('page', page);
  fixture.detectChanges();
  return fixture;
}

function buttons(element: HTMLElement): HTMLButtonElement[] {
  return [...element.querySelectorAll<HTMLButtonElement>('.pager__button')];
}

describe('page helpers', () => {
  it('counts at least one page and rounds up', () => {
    expect([pageCount(0), pageCount(10), pageCount(11), pageCount(25)]).toEqual([1, 1, 2, 3]);
  });

  it('slices ten items per page and clamps the page', () => {
    const items = Array.from({ length: 23 }, (_, index) => index);
    expect(pageSlice(items, 1)).toHaveLength(PAGE_SIZE);
    expect(pageSlice(items, 3)).toEqual([20, 21, 22]);
    expect(pageSlice(items, 9)).toEqual([20, 21, 22]);
    expect(pageSlice(items, 0)).toEqual(items.slice(0, 10));
  });
});

describe('Pager', () => {
  it('renders nothing for a single page', () => {
    expect(render(10).nativeElement.querySelector('nav')).toBeNull();
  });

  it('shows a button per page and marks the current one', () => {
    const element: HTMLElement = render(25, 2).nativeElement;
    const current = buttons(element).filter(
      (button) => button.getAttribute('aria-current') === 'page',
    );
    expect(buttons(element)).toHaveLength(5);
    expect(current.map((button) => button.textContent?.trim())).toEqual(['2']);
  });

  it('disables previous on the first page', () => {
    const first = buttons(render(25, 1).nativeElement);
    expect(first[0].disabled).toBe(true);
    expect(first.at(-1)?.disabled).toBe(false);
  });

  it('disables next on the last page', () => {
    const last = buttons(render(25, 3).nativeElement);
    expect(last[0].disabled).toBe(false);
    expect(last.at(-1)?.disabled).toBe(true);
  });

  it('changes the page on click', () => {
    const fixture = render(25, 1);
    buttons(fixture.nativeElement)[3].click();
    expect(fixture.componentInstance.page()).toBe(3);
    buttons(fixture.nativeElement).at(-1)?.click();
    expect(fixture.componentInstance.page()).toBe(3);
  });
});
