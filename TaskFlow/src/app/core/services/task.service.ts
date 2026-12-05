import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  Observable,
  tap,
  throwError,
} from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { Task } from '../../features/projects/models/task.model';
import { NotificationService } from './notification.service';
import { ProjectService } from './project.service';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly projectService = inject(ProjectService);
  private readonly notificationService = inject(NotificationService);

  private readonly apiUrl = 'http://localhost:3000/projects';

  private readonly _saving = signal<boolean>(false);
  readonly saving = this._saving.asReadonly();

  private readonly _error = signal<string | null>(null);
  readonly error = this._error.asReadonly();

  /**
   * Partie 6.2 : Ajoute une tâche au projet concerné via HTTP PATCH selon la structure db.json
   * et met à jour le Signal des projets de manière immuable
   */
  addTask(projectId: number, task: Task): Observable<Project> {
    const project = this.projectService
      .projects()
      .find((p) => String(p.id) === String(projectId));

    if (!project) {
      const msg = 'Projet introuvable pour l’ajout de la tâche.';
      this._error.set(msg);
      return throwError(() => new Error(msg));
    }

    const maxTaskId = project.tasks.reduce(
      (max, t) => Math.max(max, Number(t.id) || 0),
      0
    );
    const newTask: Task = {
      ...task,
      id: task.id && Number(task.id) > 0 ? Number(task.id) : Math.max(maxTaskId + 1, Date.now()),
    };

    const updatedTasks: Task[] = [...project.tasks, newTask];

    this._saving.set(true);
    this._error.set(null);

    return this.http
      .patch<Project>(`${this.apiUrl}/${project.id}`, { tasks: updatedTasks })
      .pipe(
        map((updated) => this.projectService.normalizeProject(updated)),
        tap((updated) => {
          this.projectService.applyUpdatedProject(updated);
          this.notificationService.success(
            `Tâche « ${newTask.title} » ajoutée au projet`
          );
        }),
        catchError((err) => {
          const message =
            'Impossible d’ajouter la tâche. Vérifiez que json-server est démarré (npm run api).';
          this._error.set(message);
          this.notificationService.error(message);
          return throwError(() => new Error(err?.message || message));
        }),
        finalize(() => this._saving.set(false))
      );
  }

  /**
   * Partie 6.2 : Modifie une tâche existante via HTTP PATCH selon la structure db.json
   * et met à jour le Signal des projets de manière immuable
   */
  updateTask(id: number, task: Task, projectId?: number): Observable<Project> {
    const targetProject =
      projectId !== undefined
        ? this.projectService
            .projects()
            .find((p) => String(p.id) === String(projectId))
        : this.projectService
            .projects()
            .find((p) => p.tasks.some((t) => String(t.id) === String(id)));

    if (!targetProject) {
      const msg = 'Projet ou tâche introuvable pour la modification.';
      this._error.set(msg);
      return throwError(() => new Error(msg));
    }

    const updatedTasks: Task[] = targetProject.tasks.map((existing) =>
      String(existing.id) === String(id)
        ? {
            ...existing,
            ...task,
            id: existing.id,
          }
        : existing
    );

    this._saving.set(true);
    this._error.set(null);

    return this.http
      .patch<Project>(`${this.apiUrl}/${targetProject.id}`, {
        tasks: updatedTasks,
      })
      .pipe(
        map((updated) => this.projectService.normalizeProject(updated)),
        tap((updated) => {
          this.projectService.applyUpdatedProject(updated);
          this.notificationService.success(
            `Tâche « ${task.title} » modifiée avec succès`
          );
        }),
        catchError((err) => {
          const message =
            'Impossible de modifier la tâche. Vérifiez que json-server est démarré (npm run api).';
          this._error.set(message);
          this.notificationService.error(message);
          return throwError(() => new Error(err?.message || message));
        }),
        finalize(() => this._saving.set(false))
      );
  }
}
