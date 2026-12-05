import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { UserService } from '../../../../core/services/user.service';
import { Task, TaskStatus } from '../../models/task.model';
import { TaskItem } from '../task-item/task-item';

export interface TaskStatusChangeEvent {
  taskId: number;
  newStatus: TaskStatus;
}

export interface TaskDeleteEvent {
  taskId: number;
}

export type TaskFilter = 'Toutes' | 'En cours' | 'Terminé';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, TaskItem],
  templateUrl: './task-list.html',
  styleUrl: './task-list.css',
})
export class TaskList implements OnInit {
  private readonly userService = inject(UserService);

  // Partie 6.3 : Input requis entre composants
  readonly tasks = input.required<Task[]>();

  // Partie 2.4 : Entrée showAssignee (true par défaut)
  readonly showAssignee = input<boolean>(true);
  readonly showEditButton = input<boolean>(true);

  // Événement taskStatusChange remonté vers le parent
  readonly taskStatusChange = output<TaskStatusChangeEvent>();

  // Bonus 7.1 : Événement taskDelete remonté vers le parent
  readonly taskDelete = output<TaskDeleteEvent>();

  // TP 6 - Partie 5.3 : Événement taskEdit remonté vers le parent
  readonly taskEdit = output<Task>();

  // Bonus 7.2 : Filtre de statut des tâches
  readonly taskFilter = signal<TaskFilter>('Toutes');

  // Liste partagée des utilisateurs provenant du service singleton
  readonly users = this.userService.users;

  // Tâches filtrées selon le filtre sélectionné (Toutes, En cours, Terminé)
  readonly filteredTasks = computed<Task[]>(() => {
    const filter = this.taskFilter();
    const list = this.tasks();
    if (filter === 'Toutes') {
      return list;
    }
    return list.filter((t) => t.status === filter);
  });

  ngOnInit(): void {
    this.userService.loadUsers();
  }

  getAssigneeName(assigneeId?: number): string {
    return this.userService.getUserNameById(assigneeId);
  }

  setTaskFilter(filter: TaskFilter): void {
    this.taskFilter.set(filter);
  }

  onTaskStatusChange(taskId: number, newStatus: TaskStatus): void {
    this.taskStatusChange.emit({ taskId, newStatus });
  }

  onTaskDelete(taskId: number): void {
    this.taskDelete.emit({ taskId });
  }

  onTaskEdit(task: Task): void {
    this.taskEdit.emit(task);
  }
}
