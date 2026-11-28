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
import { FormsModule } from '@angular/forms';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { Project } from '../../models/project.model';
import {
  ProjectCard,
  ProjectTaskDeleteEvent,
  ProjectTaskStatusChangeEvent,
} from '../project-card/project-card';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ProjectCard, EmptyState],
  templateUrl: './project-list.html',
  styleUrl: './project-list.css',
})
export class ProjectList implements OnInit {
  // Services injectés (singletons providedIn: 'root')
  private readonly projectService = inject(ProjectService);
  readonly favoritesService = inject(FavoritesService);
  readonly recentProjectsService = inject(RecentProjectsService);
  private readonly notificationService = inject(NotificationService);

  // Partie 1.3 : Identifiant du singleton ProjectService affiché pour comparaison avec UserList
  readonly projectServiceId: string = this.projectService.instanceId;

  // Partie 1.4 & 2.7 : Signals directement exposés depuis le service singleton partagé
  readonly projects = this.projectService.projects;
  readonly loading = this.projectService.loading;
  readonly error = this.projectService.error;

  // Bonus 1 : Projets récemment consultés (5 max, sans doublon)
  readonly recentProjects = this.recentProjectsService.recentProjects;

  // Filtre éventuel sur les favoris depuis l'en-tête
  readonly favoritesOnly = input<boolean>(false);
  readonly clearFavoritesFilter = output<void>();

  // Partie 11.1 : Signal pour le terme de recherche (lié à [(ngModel)])
  readonly searchTerm = signal<string>('');

  // Identifiant du projet actuellement ouvert / sélectionné
  private readonly selectedProjectId = signal<number | null>(null);

  // Projet sélectionné dérivé dynamiquement du Signal partagé (toujours à jour)
  readonly selectedProject = computed<Project | null>(() => {
    const id = this.selectedProjectId();
    if (id === null) {
      return null;
    }
    return this.projects().find((p) => Number(p.id) === Number(id)) ?? null;
  });

  // Partie 11.2 : Computed signal pour filtrer les projets selon leur nom et les favoris
  readonly filteredProjects = computed<Project[]>(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const onlyFavs = this.favoritesOnly();
    return this.projects().filter((project) => {
      const matchesName = project.name.toLowerCase().includes(term);
      const matchesFav = !onlyFavs || this.favoritesService.isFavorite(project.id);
      return matchesName && matchesFav;
    });
  });

  // Indicateurs globaux calculés en temps réel depuis le Signal projects
  readonly totalTasksCount = computed(() =>
    this.projects().reduce((sum, p) => sum + (p.tasks?.length ?? 0), 0)
  );

  readonly completedTasksTotal = computed(() =>
    this.projects().reduce(
      (sum, p) => sum + (p.tasks?.filter((t) => t.status === 'Terminé').length ?? 0),
      0
    )
  );

  constructor() {
    console.log('[ProjectList] ID ProjectService injecté :', this.projectServiceId);
  }

  // Chargement HTTP initial via le service singleton
  ngOnInit(): void {
    this.projectService.loadProjects();
  }

  retryLoad(): void {
    this.projectService.loadProjects(true);
  }

  onClearFavoritesFilter(): void {
    this.clearFavoritesFilter.emit();
  }

  // Partie 6.5 & Bonus 1 : Ouverture d'un projet -> alimente RecentProjectsService
  onProjectSelected(project: Project): void {
    console.log(project);
    this.selectedProjectId.set(project.id);
    this.recentProjectsService.addProject(project);
    this.notificationService.info(`Projet « ${project.name} » ouvert`, 2000);
  }

  clearSelection(): void {
    this.selectedProjectId.set(null);
  }

  // Partie 1.4 : Suppression d'un projet depuis ProjectList (répercutée automatiquement sur UserList)
  onProjectDelete(projectId: number): void {
    if (this.selectedProjectId() === projectId) {
      this.selectedProjectId.set(null);
    }
    this.projectService.deleteProject(projectId).subscribe();
  }

  // Partie 3.6 : Mise à jour immuable du statut d'une tâche via le service partagé
  onTaskStatusChange(event: ProjectTaskStatusChangeEvent): void {
    this.projectService.updateTaskStatus(
      event.projectId,
      event.taskId,
      event.newStatus
    );
  }

  // Bonus 7.1 : Suppression immuable d'une tâche via le service partagé
  onTaskDelete(event: ProjectTaskDeleteEvent): void {
    this.projectService.deleteTask(event.projectId, event.taskId);
  }
}
