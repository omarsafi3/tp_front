import { CommonModule } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { TaskService } from '../../../../core/services/task.service';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { TruncatePipe } from '../../../../shared/pipes/truncate-pipe';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import { Project, ProjectStatus } from '../../models/project.model';
import { Task, TaskStatus } from '../../models/task.model';
import { TaskDeleteEvent, TaskList, TaskStatusChangeEvent } from '../task-list/task-list';

export interface ProjectTaskStatusChangeEvent {
  projectId: number;
  taskId: number;
  newStatus: TaskStatus;
}

export interface ProjectTaskDeleteEvent {
  projectId: number;
  taskId: number;
}

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [CommonModule, TaskList, TaskForm, TruncatePipe, TooltipDirective],
  templateUrl: './project-card.html',
  styleUrl: './project-card.css',
})
export class ProjectCard {
  readonly favoritesService = inject(FavoritesService);
  private readonly taskService = inject(TaskService);

  readonly project = input.required<Project>();
  readonly isSelected = input<boolean>(false);

  readonly projectSelected = output<Project>();
  readonly projectDelete = output<number>();
  readonly projectEdit = output<Project>();
  readonly favoriteToggle = output<number>();
  readonly taskStatusChange = output<ProjectTaskStatusChangeEvent>();
  readonly taskDelete = output<ProjectTaskDeleteEvent>();

  // TP 6 - État du formulaire de tâche intégré à la carte projet
  readonly showTaskForm = signal<boolean>(false);
  readonly editingTask = signal<Task | null>(null);
  readonly showAllTasks = signal<boolean>(false);
  readonly taskSaving = signal<boolean>(false);
  readonly taskFormError = signal<string | null>(null);
  readonly taskFormSuccess = signal<string | null>(null);

  readonly displayedTasks = computed<Task[]>(() => {
    const tasks = this.project().tasks;
    return this.showAllTasks() ? tasks : tasks.slice(0, 3);
  });

  readonly isFavorite = computed<boolean>(() =>
    this.favoritesService.isFavorite(this.project().id)
  );

  readonly completedTasksCount = computed<number>(() => {
    const tasks = this.project().tasks;
    if (!tasks || tasks.length === 0) {
      return 0;
    }
    return tasks.filter((t) => t.status === 'Terminé').length;
  });

  readonly completionRate = computed<number | null>(() => {
    const total = this.project().tasks?.length ?? 0;
    if (total === 0) {
      return null;
    }
    return this.completedTasksCount() / total;
  });

  readonly averageCostPerTask = computed<number | null>(() => {
    const taskCount = this.project().tasks?.length ?? 0;
    const budget = this.project().budget;
    if (taskCount === 0 || budget === undefined) {
      return null;
    }
    return budget / taskCount;
  });

  readonly tasksByPriority = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {
      Basse: 0,
      Haute: 0,
      Moyenne: 0,
    };
    for (const task of this.project().tasks) {
      if (task.priority in counts) {
        counts[task.priority]++;
      }
    }
    return counts;
  });

  get barColor(): string {
    const rate = (this.completionRate() ?? 0) * 100;
    if (rate < 34) {
      return '#ef4444';
    }
    if (rate <= 66) {
      return '#f59e0b';
    }
    return '#10b981';
  }

  getPriorityBadgeClass(priority: string): string {
    switch (priority) {
      case 'Haute':
        return 'bg-rose-50 text-rose-700 border-rose-200 tf-badge-rose';
      case 'Moyenne':
        return 'bg-amber-50 text-amber-700 border-amber-200 tf-badge-amber';
      case 'Basse':
      default:
        return 'bg-zinc-100 text-zinc-600 border-zinc-200 tf-badge-neutral';
    }
  }

  toggleFavorite(): void {
    this.favoritesService.toggle(this.project().id);
    this.favoriteToggle.emit(this.project().id);
  }

  deleteProject(): void {
    this.projectDelete.emit(this.project().id);
  }

  editProject(): void {
    this.projectEdit.emit(this.project());
  }

  openAddTaskForm(): void {
    this.editingTask.set(null);
    this.taskFormError.set(null);
    this.taskFormSuccess.set(null);
    this.showTaskForm.set(true);
  }

  onTaskEdit(task: Task): void {
    this.editingTask.set({ ...task });
    this.taskFormError.set(null);
    this.taskFormSuccess.set(null);
    this.showTaskForm.set(true);
  }

  onTaskFormCancel(): void {
    this.showTaskForm.set(false);
    this.editingTask.set(null);
    this.taskFormError.set(null);
  }

  onTaskFormSubmit(task: Task): void {
    this.taskSaving.set(true);
    this.taskFormError.set(null);
    this.taskFormSuccess.set(null);

    const editing = this.editingTask();
    const request$ = editing
      ? this.taskService.updateTask(editing.id, task, this.project().id)
      : this.taskService.addTask(this.project().id, task);

    request$.subscribe({
      next: () => {
        this.taskSaving.set(false);
        this.showTaskForm.set(false);
        this.editingTask.set(null);
        this.showAllTasks.set(true);
        this.taskFormSuccess.set(
          editing
            ? `Tâche « ${task.title} » modifiée avec succès.`
            : `Tâche « ${task.title} » ajoutée au projet.`
        );
      },
      error: (err: Error) => {
        this.taskSaving.set(false);
        this.taskFormError.set(
          err?.message || "Impossible d'enregistrer la tâche."
        );
      },
    });
  }

  toggleShowAllTasks(): void {
    this.showAllTasks.update((v) => !v);
  }

  selectProject(): void {
    this.projectSelected.emit(this.project());
  }

  onTaskStatusChange(event: TaskStatusChangeEvent): void {
    this.taskStatusChange.emit({
      projectId: this.project().id,
      taskId: event.taskId,
      newStatus: event.newStatus,
    });
  }

  onTaskDelete(event: TaskDeleteEvent): void {
    this.taskDelete.emit({
      projectId: this.project().id,
      taskId: event.taskId,
    });
  }

  getStatusBadgeClass(status: ProjectStatus): string {
    switch (status) {
      case 'Terminé':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 tf-badge-emerald';
      case 'En cours':
        return 'bg-blue-50 text-blue-700 border-blue-200 tf-badge-blue';
      case 'En attente':
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200 tf-badge-amber';
    }
  }
}
