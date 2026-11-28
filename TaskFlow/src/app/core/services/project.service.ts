import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { TaskStatus } from '../../features/projects/models/task.model';
import { FavoritesService } from './favorites.service';
import { NotificationService } from './notification.service';
import { RecentProjectsService } from './recent-projects.service';

@Injectable({
  providedIn: 'root',
})
export class ProjectService {
  private readonly http = inject(HttpClient);
  private readonly favoritesService = inject(FavoritesService);
  private readonly recentProjectsService = inject(RecentProjectsService);
  private readonly notificationService = inject(NotificationService);

  private readonly apiUrl = 'http://localhost:3000/projects';

  // Partie 1.1 : Identifiant aléatoire pour vérifier le singleton via l'injection de dépendances
  readonly instanceId: string = Math.random().toString(36).substring(2, 8).toUpperCase();

  // État partagé dans le service singleton (Partie 1.4 : sans code de synchronisation entre composants)
  private readonly _projects = signal<Project[]>([]);
  readonly projects = this._projects.asReadonly();

  // Partie 2.7 : Signals pour le chargement et les erreurs HTTP
  private readonly _loading = signal<boolean>(false);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<string | null>(null);
  readonly error = this._error.asReadonly();

  private hasLoaded = false;

  constructor() {
    // Partie 1.1 & 1.2 : Affiché une seule fois dans la console grâce au singleton root
    console.log(`[ProjectService] Instance créée — ID : ${this.instanceId}`);
  }

  /**
   * Récupère la liste des projets depuis le serveur HTTP (json-server)
   */
  getProjects(): Observable<Project[]> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<Project[]>(this.apiUrl).pipe(
      map((projects) => projects.map((project) => this.normalizeProject(project))),
      tap((projects) => {
        this._projects.set(projects);
        this.hasLoaded = true;
      }),
      catchError(() => {
        this._error.set(
          'Impossible de charger les projets. Vérifiez que json-server est démarré (npm run api).'
        );
        return of([] as Project[]);
      }),
      finalize(() => this._loading.set(false))
    );
  }

  /**
   * Charge les projets une seule fois (ou force le rechargement si demandé)
   * afin de préserver l'état partagé entre les vues
   */
  loadProjects(force = false): void {
    if (this.hasLoaded && !force) {
      return;
    }
    this.getProjects().subscribe();
  }

  /**
   * Supprime un projet du serveur HTTP et de l'état partagé du service (Partie 1.4)
   */
  deleteProject(projectId: number): Observable<void> {
    const normalizedId = Number(projectId);
    const target = this._projects().find((p) => Number(p.id) === normalizedId);

    this._projects.update((list) =>
      list.filter((project) => Number(project.id) !== normalizedId)
    );
    this.favoritesService.remove(normalizedId);
    this.recentProjectsService.removeProject(normalizedId);

    return this.http.delete<void>(`${this.apiUrl}/${projectId}`).pipe(
      tap(() => {
        this.notificationService.success(
          target ? `Projet « ${target.name} » supprimé` : 'Projet supprimé'
        );
      }),
      catchError(() => {
        // Restaurer la liste si l'appel DELETE échoue côté serveur
        if (target) {
          this._projects.update((list) =>
            [...list, target].sort((a, b) => Number(a.id) - Number(b.id))
          );
        }
        this._error.set(
          'La suppression du projet sur le serveur a échoué (vérifiez npm run api).'
        );
        this.notificationService.error('Erreur lors de la suppression du projet');
        return of(undefined);
      })
    );
  }

  /**
   * Met à jour le statut d'une tâche de manière immuable et persiste via HTTP PATCH
   */
  updateTaskStatus(
    projectId: number,
    taskId: number,
    newStatus: TaskStatus
  ): void {
    const normalizedProjectId = Number(projectId);
    const normalizedTaskId = Number(taskId);
    let updatedTasks: Project['tasks'] | null = null;
    let updatedProject: Project | null = null;

    this._projects.update((currentProjects) =>
      currentProjects.map((project) => {
        if (Number(project.id) !== normalizedProjectId) {
          return project;
        }
        updatedTasks = project.tasks.map((task) =>
          Number(task.id) === normalizedTaskId
            ? { ...task, status: newStatus }
            : task
        );
        updatedProject = {
          ...project,
          tasks: updatedTasks,
        };
        return updatedProject;
      })
    );

    if (updatedProject) {
      this.recentProjectsService.updateProject(updatedProject);
    }

    if (updatedTasks) {
      this.http
        .patch<Project>(`${this.apiUrl}/${projectId}`, { tasks: updatedTasks })
        .pipe(
          catchError(() => {
            this.notificationService.warning(
              'Statut mis à jour localement (serveur API indisponible)'
            );
            return of(null);
          })
        )
        .subscribe();
    }

    this.notificationService.info(`Statut de la tâche : ${newStatus}`, 2000);
  }

  /**
   * Supprime une tâche d'un projet de manière immuable et persiste via HTTP PATCH
   */
  deleteTask(projectId: number, taskId: number): void {
    const normalizedProjectId = Number(projectId);
    const normalizedTaskId = Number(taskId);
    let updatedTasks: Project['tasks'] | null = null;
    let updatedProject: Project | null = null;

    this._projects.update((currentProjects) =>
      currentProjects.map((project) => {
        if (Number(project.id) !== normalizedProjectId) {
          return project;
        }
        updatedTasks = project.tasks.filter(
          (task) => Number(task.id) !== normalizedTaskId
        );
        updatedProject = {
          ...project,
          tasks: updatedTasks,
        };
        return updatedProject;
      })
    );

    if (updatedProject) {
      this.recentProjectsService.updateProject(updatedProject);
    }

    if (updatedTasks) {
      this.http
        .patch<Project>(`${this.apiUrl}/${projectId}`, { tasks: updatedTasks })
        .pipe(
          catchError(() => {
            this.notificationService.warning(
              'Tâche supprimée localement (serveur API indisponible)'
            );
            return of(null);
          })
        )
        .subscribe();
    }

    this.notificationService.success('Tâche supprimée', 2200);
  }

  /**
   * Normalise l'id (json-server v1 convertit les ids numériques en chaînes)
   */
  private normalizeProject(project: Project): Project {
    const numericId = Number(project.id);
    return {
      ...project,
      id: Number.isNaN(numericId) ? project.id : numericId,
      tasks: (project.tasks ?? []).map((task) => ({
        ...task,
        id: Number.isNaN(Number(task.id)) ? task.id : Number(task.id),
        assigneeId:
          task.assigneeId !== undefined && task.assigneeId !== null
            ? Number(task.assigneeId)
            : undefined,
      })),
    };
  }
}
