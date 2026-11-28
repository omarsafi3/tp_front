import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  computed,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { NotificationService } from './notification.service';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'taskflow-theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly notificationService = inject(NotificationService);

  private readonly _theme = signal<ThemeMode>('light');
  readonly theme = this._theme.asReadonly();
  readonly isDark = computed<boolean>(() => this._theme() === 'dark');

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const saved = this.readSavedTheme();
      this.applyTheme(saved);
    }
  }

  toggle(): void {
    const next: ThemeMode = this._theme() === 'light' ? 'dark' : 'light';
    this.setTheme(next);
    this.notificationService.info(
      next === 'dark' ? 'Thème sombre activé' : 'Thème clair activé',
      2000
    );
  }

  setTheme(mode: ThemeMode): void {
    this._theme.set(mode);
    if (isPlatformBrowser(this.platformId)) {
      this.applyTheme(mode);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        // Ignorer si le stockage local est indisponible
      }
    }
  }

  private readSavedTheme(): ThemeMode {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'dark' || stored === 'light') {
        return stored;
      }
    } catch {
      // Ignorer
    }
    return 'light';
  }

  private applyTheme(mode: ThemeMode): void {
    this._theme.set(mode);
    const root = this.document?.documentElement;
    if (root) {
      root.classList.toggle('dark', mode === 'dark');
    }
  }
}
