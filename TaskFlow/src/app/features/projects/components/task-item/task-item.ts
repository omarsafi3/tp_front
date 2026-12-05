import { CommonModule } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Task, TaskPriority, TaskStatus } from '../../models/task.model';
import { TruncatePipe } from '../../../../shared/pipes/truncate-pipe';
import { DeadlinePipe } from '../../../../shared/pipes/deadline-pipe';
import { InitialsPipe } from '../../../../shared/pipes/initials-pipe';
import { HighlightDirective } from '../../../../shared/directives/highlight.directive';
import { OverdueDirective } from '../../../../shared/directives/overdue.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { TaskStatusBadge } from '../../../../shared/components/task-status-badge/task-status-badge';

@Component({
  selector: 'app-task-item',
  standalone: true,
  imports: [
    CommonModule,
    TruncatePipe,
    DeadlinePipe,
    InitialsPipe,
    HighlightDirective,
    OverdueDirective,
    TooltipDirective,
    TaskStatusBadge,
  ],
  templateUrl: './task-item.html',
  styleUrl: './task-item.css',
})
export class TaskItem {
  readonly task = input.required<Task>();
  readonly showAssignee = input<boolean>(true);
  readonly assigneeName = input<string>();
  readonly showEditButton = input<boolean>(true);

  readonly taskStatusChange = output<TaskStatus>();
  readonly taskDelete = output<number>();
  readonly taskEdit = output<Task>();

  readonly resolvedAssigneeName = computed<string>(() => {
    const provided = this.assigneeName()?.trim();
    return provided ? provided : 'Non assigné';
  });

  getNextStatus(current: TaskStatus): TaskStatus {
    switch (current) {
      case 'En attente':
        return 'En cours';
      case 'En cours':
        return 'Terminé';
      case 'Terminé':
      default:
        return 'En attente';
    }
  }

  changeStatus(): void {
    const nextStatus = this.getNextStatus(this.task().status);
    this.taskStatusChange.emit(nextStatus);
  }

  deleteTask(): void {
    this.taskDelete.emit(this.task().id);
  }

  editTask(): void {
    this.taskEdit.emit(this.task());
  }

  getTaskStatusBorderClass(status: TaskStatus): string {
    switch (status) {
      case 'Terminé':
        return 'border-l-4 border-l-emerald-500';
      case 'En cours':
        return 'border-l-4 border-l-blue-500';
      case 'En attente':
      default:
        return 'border-l-4 border-l-amber-500';
    }
  }

  getStatusBadgeClass(status: TaskStatus): string {
    switch (status) {
      case 'Terminé':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200';
      case 'En cours':
        return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
      case 'En attente':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200';
    }
  }

  getPriorityBadgeClass(priority: TaskPriority): string {
    switch (priority) {
      case 'Haute':
        return 'bg-rose-100 text-rose-700 border-rose-200 tf-badge-rose';
      case 'Moyenne':
        return 'bg-orange-100 text-orange-700 border-orange-200 tf-badge-amber';
      case 'Basse':
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200 tf-badge-neutral';
    }
  }

  getStatusProgressStyle(): { width: string; backgroundColor: string } {
    switch (this.task().status) {
      case 'Terminé':
        return { width: '100%', backgroundColor: '#10b981' };
      case 'En cours':
        return { width: '55%', backgroundColor: '#3b82f6' };
      case 'En attente':
      default:
        return { width: '15%', backgroundColor: '#f59e0b' };
    }
  }
}
