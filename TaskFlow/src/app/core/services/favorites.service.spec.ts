import { TestBed } from '@angular/core/testing';
import { FavoritesService } from './favorites.service';

describe('FavoritesService', () => {
  let service: FavoritesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoritesService);
  });

  it('should start with 0 favorites', () => {
    expect(service.count()).toBe(0);
    expect(service.isFavorite(1)).toBe(false);
  });

  it('should toggle favorites on and off and update count() reactively', () => {
    service.toggle(1);
    expect(service.isFavorite(1)).toBe(true);
    expect(service.count()).toBe(1);

    service.toggle(2);
    expect(service.isFavorite(2)).toBe(true);
    expect(service.count()).toBe(2);

    service.toggle(1);
    expect(service.isFavorite(1)).toBe(false);
    expect(service.count()).toBe(1);
  });

  it('should remove a deleted project from favorites', () => {
    service.toggle(3);
    expect(service.count()).toBe(1);

    service.remove(3);
    expect(service.isFavorite(3)).toBe(false);
    expect(service.count()).toBe(0);
  });
});
