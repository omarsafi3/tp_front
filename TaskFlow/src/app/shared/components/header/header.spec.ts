import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FavoritesService } from '../../../core/services/favorites.service';
import { Header } from './header';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;
  let favoritesService: FavoritesService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
    }).compileComponents();

    favoritesService = TestBed.inject(FavoritesService);
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should display "Favoris (count())" and update reactively when favorites change', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Favoris (0)');

    favoritesService.toggle(1);
    favoritesService.toggle(2);
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Favoris (2)');
  });

  it('should emit favoritesFilterToggle when clicking the favorites badge', () => {
    let clicked = false;
    fixture.componentInstance.favoritesFilterToggle.subscribe(() => {
      clicked = true;
    });

    const btn = fixture.debugElement.query(By.css('.header-favorites-badge'));
    btn.nativeElement.click();
    expect(clicked).toBe(true);
  });
});
