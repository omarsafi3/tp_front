import { computed, inject, Injectable, signal } from '@angular/core';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly notificationService = inject(NotificationService);

  // Signal contenant les identifiants des projets favoris (string-normalized pour supporter json-server v1)
  private readonly _favoriteIds = signal<string[]>([]);
  readonly favoriteIds = this._favoriteIds.asReadonly();

  // Nombre total de favoris calculé réactivement
  readonly count = computed<number>(() => this._favoriteIds().length);

  /**
   * Ajoute ou retire un projet des favoris de manière immuable
   */
  toggle(projectId: number | string): void {
    const key = String(projectId);
    const exists = this._favoriteIds().includes(key);

    this._favoriteIds.update((ids) =>
      exists ? ids.filter((id) => id !== key) : [...ids, key]
    );

    this.notificationService.info(
      exists ? 'Projet retiré des favoris ☆' : 'Projet ajouté aux favoris ★',
      2200
    );
  }

  /**
   * Indique si le projet fait partie des favoris
   */
  isFavorite(projectId: number | string): boolean {
    return this._favoriteIds().includes(String(projectId));
  }

  /**
   * Retire un projet supprimé des favoris
   */
  remove(projectId: number | string): void {
    const key = String(projectId);
    if (this._favoriteIds().includes(key)) {
      this._favoriteIds.update((ids) => ids.filter((id) => id !== key));
    }
  }
}
