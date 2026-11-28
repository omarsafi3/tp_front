import { computed, inject, Injectable, signal } from '@angular/core';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly notificationService = inject(NotificationService);

  // Signal contenant les identifiants des projets favoris
  private readonly _favoriteIds = signal<number[]>([]);
  readonly favoriteIds = this._favoriteIds.asReadonly();

  // Nombre total de favoris calculé réactivement
  readonly count = computed<number>(() => this._favoriteIds().length);

  /**
   * Ajoute ou retire un projet des favoris de manière immuable
   */
  toggle(projectId: number): void {
    const normalizedId = Number(projectId);
    const exists = this._favoriteIds().includes(normalizedId);

    this._favoriteIds.update((ids) =>
      exists
        ? ids.filter((id) => id !== normalizedId)
        : [...ids, normalizedId]
    );

    this.notificationService.info(
      exists ? 'Projet retiré des favoris ☆' : 'Projet ajouté aux favoris ★',
      2200
    );
  }

  /**
   * Indique si le projet fait partie des favoris
   */
  isFavorite(projectId: number): boolean {
    return this._favoriteIds().includes(Number(projectId));
  }

  /**
   * Retire un projet supprimé des favoris
   */
  remove(projectId: number): void {
    const normalizedId = Number(projectId);
    if (this._favoriteIds().includes(normalizedId)) {
      this._favoriteIds.update((ids) => ids.filter((id) => id !== normalizedId));
    }
  }
}
