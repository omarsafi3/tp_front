import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { InitialsPipe } from '../../../../shared/pipes/initials-pipe';
import {
  ProjectTaskDeleteEvent,
  ProjectTaskStatusChangeEvent,
} from '../../../projects/components/project-card/project-card';
import { User } from '../../models/user.model';
import { UserCard } from '../user-card/user-card';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, UserCard, EmptyState, InitialsPipe],
  templateUrl: './user-list.html',
  styleUrl: './user-list.css',
})
export class UserList implements OnInit {
  // Services injectés (singletons providedIn: 'root')
  private readonly userService = inject(UserService);
  private readonly projectService = inject(ProjectService);

  // Partie 1.3 : Identifiant du singleton ProjectService (doit être identique à ProjectList)
  readonly projectServiceId: string = this.projectService.instanceId;
  readonly userServiceId: string = this.userService.instanceId;

  // Partie 1.4 & 2.7 : État partagé et signaux loading/error directement lus depuis les services singletons
  readonly users = this.userService.users;
  readonly projects = this.projectService.projects;
  readonly loading = computed(
    () => this.userService.loading() || this.projectService.loading()
  );
  readonly error = computed(
    () => this.userService.error() || this.projectService.error()
  );

  readonly searchTerm = signal<string>('');
  readonly selectedUser = signal<User | null>(null);

  // Filtre par statut d'activité
  readonly activeFilter = signal<'Tous' | 'Actifs' | 'Inactifs'>('Tous');

  // Statistiques calculées
  readonly totalUsersCount = computed(() => this.users().length);
  readonly activeUsersCount = computed(() => this.users().filter((u) => u.active).length);
  readonly inactiveUsersCount = computed(() => this.users().filter((u) => !u.active).length);

  // Utilisateurs filtrés par recherche et par statut
  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const filter = this.activeFilter();

    return this.users().filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.role.toLowerCase().includes(term);

      const matchesFilter =
        filter === 'Tous' ||
        (filter === 'Actifs' && user.active) ||
        (filter === 'Inactifs' && !user.active);

      return matchesSearch && matchesFilter;
    });
  });

  constructor() {
    console.log('[UserList] ID ProjectService injecté :', this.projectServiceId);
  }

  ngOnInit(): void {
    this.userService.loadUsers();
    this.projectService.loadProjects();
  }

  retryLoad(): void {
    this.userService.loadUsers(true);
    this.projectService.loadProjects(true);
  }

  // Communication avec UserCard via output
  onUserSelected(user: User): void {
    console.log('Utilisateur sélectionné :', user);
    this.selectedUser.set(user);
  }

  setActiveFilter(filter: 'Tous' | 'Actifs' | 'Inactifs'): void {
    this.activeFilter.set(filter);
  }

  // Mise à jour immuable du statut d'une tâche depuis la vue "Par user" via le service partagé
  onTaskStatusChange(event: ProjectTaskStatusChangeEvent): void {
    this.projectService.updateTaskStatus(
      event.projectId,
      event.taskId,
      event.newStatus
    );
  }

  // Suppression immuable d'une tâche depuis la vue "Par user" via le service partagé
  onTaskDelete(event: ProjectTaskDeleteEvent): void {
    this.projectService.deleteTask(event.projectId, event.taskId);
  }
}
