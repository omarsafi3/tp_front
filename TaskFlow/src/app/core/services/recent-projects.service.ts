import { Injectable, signal } from '@angular/core';
import { Project } from '../../features/projects/models/project.model';

const MAX_RECENT_PROJECTS = 5;

@Injectable({
  providedIn: 'root',
})
export class RecentProjectsService {
  // Bonus 1 : Signal contenant les derniers projets consultés (5 maximum, sans doublon)
  private readonly _recentProjects = signal<Project[]>([]);
  readonly recentProjects = this._recentProjects.asReadonly();

  /**
   * Enregistre un projet consulté en tête de liste, sans doublon, limité à 5 éléments
   */
  addProject(project: Project): void {
    this._recentProjects.update((current) =>
      [project, ...current.filter((p) => Number(p.id) !== Number(project.id))].slice(
        0,
        MAX_RECENT_PROJECTS
      )
    );
  }

  /**
   * Met à jour un projet déjà présent dans l'historique si ses tâches évoluent
   */
  updateProject(updated: Project): void {
    this._recentProjects.update((current) =>
      current.map((p) => (Number(p.id) === Number(updated.id) ? updated : p))
    );
  }

  /**
   * Retire un projet supprimé de la liste des projets récents
   */
  removeProject(projectId: number): void {
    const normalizedId = Number(projectId);
    this._recentProjects.update((current) =>
      current.filter((p) => Number(p.id) !== normalizedId)
    );
  }

  /**
   * Réinitialise l'historique des projets récents
   */
  clear(): void {
    this._recentProjects.set([]);
  }
}
