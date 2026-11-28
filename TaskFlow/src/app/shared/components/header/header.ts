import { CommonModule } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { FavoritesService } from '../../../core/services/favorites.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ViewMode, ViewToggle } from '../view-toggle/view-toggle';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, ViewToggle],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  // Injection des services singletons dans l'en-tête (Partie 3.3 & Bonus 2)
  readonly favoritesService = inject(FavoritesService);
  readonly themeService = inject(ThemeService);

  readonly title = input<string>('TaskFlow');
  readonly currentView = input<ViewMode>('tasks');
  readonly favoritesFilterActive = input<boolean>(false);

  readonly viewChange = output<ViewMode>();
  readonly favoritesFilterToggle = output<void>();

  onViewChange(view: ViewMode): void {
    this.viewChange.emit(view);
  }

  onToggleFavoritesFilter(): void {
    this.favoritesFilterToggle.emit();
  }

  onToggleTheme(): void {
    this.themeService.toggle();
  }
}
