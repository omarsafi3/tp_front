import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { TaskStatus } from '../../../features/projects/models/task.model';

@Component({
  selector: 'app-task-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-status-badge.html',
  styleUrl: './task-status-badge.css',
})
export class TaskStatusBadge {
  readonly status = input.required<TaskStatus | string>();

  readonly badgeClass = computed<string>(() => {
    switch (this.status()) {
      case 'Terminé':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 tf-badge-emerald';
      case 'En cours':
        return 'bg-blue-100 text-blue-800 border-blue-200 tf-badge-blue';
      case 'En attente':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200 tf-badge-amber';
    }
  });

  readonly dotClass = computed<string>(() => {
    switch (this.status()) {
      case 'Terminé':
        return 'bg-emerald-500';
      case 'En cours':
        return 'bg-blue-500';
      case 'En attente':
      default:
        return 'bg-amber-500';
    }
  });
}
