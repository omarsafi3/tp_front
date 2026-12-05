import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  Observable,
  of,
  tap,
  throwError,
} from 'rxjs';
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

  // Signals pour le chargement, la sauvegarde et les erreurs HTTP
  private readonly _loading = signal<boolean>(false);
  readonly loading = this._loading.asReadonly();

  private readonly _saving = signal<boolean>(false);
  readonly saving = this._saving.asReadonly();

  private readonly _error = signal<string | null>(null);
  readonly error = this._error.asReadonly();

  private hasLoaded = false;

  constructor() {
    console.log(`[ProjectService] Instance créée — ID : ${this.instanceId}`);
  }

  /**
   * Compare deux identifiants en gérant à la fois les nombres et les chaînes json-server v1
   */
  private sameId(a: number | string | undefined, b: number | string | undefined): boolean {
    return a !== undefined && b !== undefined && a !== null && b !== null && String(a) === String(b);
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
   * Partie 6.1 : Ajoute un nouveau projet via HTTP POST et met à jour le Signal de façon immuable
   */
  addProject(project: Project): Observable<Project> {
    this._saving.set(true);
    this._error.set(null);

    // Omettre un éventuel id factice pour laisser json-server générer un id propre
    const { id: _ignoredId, ...payload } = project;
    const body = {
      ...payload,
      tasks: payload.tasks ?? [],
    };

    return this.http.post<Project>(this.apiUrl, body).pipe(
      map((created) => this.normalizeProject(created)),
      tap((created) => {
        this._projects.update((list) => [...list, created]);
        this.notificationService.success(
          `Projet « ${created.name} » créé avec succès`
        );
      }),
      catchError((err) => {
        const message =
          'Impossible d’ajouter le projet. Vérifiez que json-server est démarré (npm run api).';
        this._error.set(message);
        this.notificationService.error(message);
        return throwError(() => new Error(err?.message || message));
      }),
      finalize(() => this._saving.set(false))
    );
  }

  /**
   * Partie 6.1 : Modifie un projet existant via HTTP PATCH et met à jour le Signal de façon immuable
   */
  updateProject(id: number, project: Project): Observable<Project> {
    this._saving.set(true);
    this._error.set(null);

    const payload = {
      name: project.name,
      description: project.description,
      status: project.status,
      startDate: project.startDate,
      budget: project.budget,
    };

    return this.http.patch<Project>(`${this.apiUrl}/${id}`, payload).pipe(
      map((updated) => this.normalizeProject(updated)),
      tap((updated) => {
        this.applyUpdatedProject(updated);
        this.notificationService.success(
          `Projet « ${updated.name} » mis à jour`
        );
      }),
      catchError((err) => {
        const message =
          'Impossible de modifier le projet. Vérifiez que json-server est démarré (npm run api).';
        this._error.set(message);
        this.notificationService.error(message);
        return throwError(() => new Error(err?.message || message));
      }),
      finalize(() => this._saving.set(false))
    );
  }

  /**
   * Met à jour un projet dans le Signal de manière immuable (utilisé aussi par TaskService)
   */
  applyUpdatedProject(updated: Project): void {
    const normalized = this.normalizeProject(updated);
    this._projects.update((currentProjects) =>
      currentProjects.map((project) =>
        this.sameId(project.id, normalized.id) ? normalized : project
      )
    );
    this.recentProjectsService.updateProject(normalized);
  }

  /**
   * Supprime un projet du serveur HTTP et de l'état partagé du service (Partie 1.4)
   */
  deleteProject(projectId: number): Observable<void> {
    const target = this._projects().find((p) => this.sameId(p.id, projectId));

    this._projects.update((list) =>
      list.filter((project) => !this.sameId(project.id, projectId))
    );
    this.favoritesService.remove(projectId);
    this.recentProjectsService.removeProject(projectId);

    return this.http.delete<void>(`${this.apiUrl}/${projectId}`).pipe(
      tap(() => {
        this.notificationService.success(
          target ? `Projet « ${target.name} » supprimé` : 'Projet supprimé'
        );
      }),
      catchError(() => {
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
    let updatedTasks: Project['tasks'] | null = null;
    let updatedProject: Project | null = null;

    this._projects.update((currentProjects) =>
      currentProjects.map((project) => {
        if (!this.sameId(project.id, projectId)) {
          return project;
        }
        updatedTasks = project.tasks.map((task) =>
          this.sameId(task.id, taskId) ? { ...task, status: newStatus } : task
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
    let updatedTasks: Project['tasks'] | null = null;
    let updatedProject: Project | null = null;

    this._projects.update((currentProjects) =>
      currentProjects.map((project) => {
        if (!this.sameId(project.id, projectId)) {
          return project;
        }
        updatedTasks = project.tasks.filter(
          (task) => !this.sameId(task.id, taskId)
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
   * Normalise l'id (json-server v1 convertit les ids numériques en chaînes et génère des ids hexa lors des POST)
   */
  normalizeProject(project: Project): Project {
    const rawId = project.id as number | string;
    const isNumericStr =
      typeof rawId === 'number' ||
      (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()));
    const normalizedId = isNumericStr ? Number(rawId) : rawId;

    return {
      ...project,
      id: normalizedId as number,
      tasks: (project.tasks ?? []).map((task) => {
        const rawTaskId = task.id as number | string;
        const isTaskNum =
          typeof rawTaskId === 'number' ||
          (typeof rawTaskId === 'string' && /^\d+$/.test(rawTaskId.trim()));
        return {
          ...task,
          id: (isTaskNum ? Number(rawTaskId) : rawTaskId) as number,
          assigneeId:
            task.assigneeId !== undefined && task.assigneeId !== null
              ? Number(task.assigneeId)
              : undefined,
        };
      }),
    };
  }
}
