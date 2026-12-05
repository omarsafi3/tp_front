import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import { ProjectCard, ProjectTaskStatusChangeEvent } from './project-card';
import { Project } from '../../models/project.model';

describe('ProjectCard', () => {
  let component: ProjectCard;
  let fixture: ComponentFixture<ProjectCard>;
  let favoritesService: FavoritesService;

  const mockProject: Project = {
    id: 42,
    name: 'Test Project',
    description: 'Test Description',
    status: 'En cours',
    tasks: [
      {
        id: 101,
        title: 'Tâche test 1',
        priority: 'Haute',
        status: 'En attente',
      },
      {
        id: 102,
        title: 'Tâche test 2',
        priority: 'Moyenne',
        status: 'Terminé',
      },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectCard],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    favoritesService = TestBed.inject(FavoritesService);
    fixture = TestBed.createComponent(ProjectCard);
    fixture.componentRef.setInput('project', mockProject);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compute completedTasksCount and completionRate accurately', () => {
    expect(component.completedTasksCount()).toBe(1);
    expect(component.completionRate()).toBe(0.5); // 1 / 2 = 50%
  });

  it('should update completedTasksCount and completionRate immediately when project tasks change', async () => {
    fixture.componentRef.setInput('project', {
      ...mockProject,
      tasks: [
        {
          id: 101,
          title: 'Tâche test 1',
          priority: 'Haute',
          status: 'Terminé',
        },
        {
          id: 102,
          title: 'Tâche test 2',
          priority: 'Moyenne',
          status: 'Terminé',
        },
      ],
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.completedTasksCount()).toBe(2);
    expect(component.completionRate()).toBe(1); // 2 / 2 = 100%
  });

  it('should display completed tasks count in template', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('1/2 terminées');
  });

  it('should emit taskStatusChange with projectId without mutating input project', () => {
    let emitted: ProjectTaskStatusChangeEvent | null = null;
    component.taskStatusChange.subscribe((event) => {
      emitted = event;
    });

    component.onTaskStatusChange({ taskId: 101, newStatus: 'En cours' });

    expect(emitted).toEqual({
      projectId: 42,
      taskId: 101,
      newStatus: 'En cours',
    });

    // Verify input data was NOT mutated
    expect(component.project().tasks[0].status).toBe('En attente');
  });

  it('should emit projectSelected when selectProject is called', () => {
    let selected: Project | null = null;
    component.projectSelected.subscribe((proj) => {
      selected = proj;
    });

    component.selectProject();
    expect(selected).toEqual(mockProject);
  });

  it('should emit taskDelete with projectId when task deletion is triggered', () => {
    let deleteEvent: { projectId: number; taskId: number } | null = null;
    component.taskDelete.subscribe((ev) => {
      deleteEvent = ev;
    });

    component.onTaskDelete({ taskId: 101 });
    expect(deleteEvent).toEqual({
      projectId: 42,
      taskId: 101,
    });
  });

  it('should truncate long uppercase project names with "..." using TruncatePipe', async () => {
    fixture.componentRef.setInput('project', {
      ...mockProject,
      name: 'Migration base de données',
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const heading = compiled.querySelector('h3');
    expect(heading?.textContent?.trim()).toBe('MIGRATION BASE DE DO...');
  });

  it('should toggle favorite status ★ / ☆ and call FavoritesService.toggle()', () => {
    const favBtn = fixture.debugElement.query(By.css('.favorite-btn'));
    expect(favBtn).toBeTruthy();
    expect((favBtn.nativeElement as HTMLElement).textContent?.trim()).toBe('☆');

    favBtn.nativeElement.click();
    fixture.detectChanges();

    expect(favoritesService.isFavorite(42)).toBe(true);
    expect((favBtn.nativeElement as HTMLElement).textContent?.trim()).toBe('★');

    favBtn.nativeElement.click();
    fixture.detectChanges();

    expect(favoritesService.isFavorite(42)).toBe(false);
    expect((favBtn.nativeElement as HTMLElement).textContent?.trim()).toBe('☆');
  });

  it('should emit projectDelete when clicking the project delete button', () => {
    let deletedProjectId: number | null = null;
    component.projectDelete.subscribe((id) => {
      deletedProjectId = id;
    });

    const delBtn = fixture.debugElement.query(By.css('.project-delete-btn'));
    expect(delBtn).toBeTruthy();
    delBtn.nativeElement.click();

    expect(deletedProjectId).toBe(42);
  });

  it('should emit projectEdit when clicking the Modifier button', () => {
    let editedProject: Project | null = null;
    component.projectEdit.subscribe((p) => {
      editedProject = p;
    });

    const editBtn = fixture.debugElement.query(By.css('.project-edit-btn'));
    expect(editBtn).toBeTruthy();
    editBtn.nativeElement.click();

    expect(editedProject).toEqual(mockProject);
  });

  it('should open TaskForm when clicking "Ajouter une tâche" and add task via TaskService', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    const projectService = TestBed.inject(ProjectService);
    httpMock.match('http://localhost:3000/projects');
    projectService.getProjects().subscribe();
    httpMock.expectOne('http://localhost:3000/projects').flush([mockProject]);

    const addBtn = fixture.debugElement.query(By.css('.add-task-btn'));
    expect(addBtn).toBeTruthy();
    addBtn.nativeElement.click();
    fixture.detectChanges();

    httpMock.match('http://localhost:3000/users').forEach((req) => req.flush([]));
    const taskFormDebug = fixture.debugElement.query(By.directive(TaskForm));
    expect(taskFormDebug).toBeTruthy();

    component.onTaskFormSubmit({
      id: 999,
      title: 'Nouvelle tâche TP6',
      priority: 'Haute',
      status: 'En attente',
      dueDate: '2026-12-20',
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/42');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({
      ...mockProject,
      tasks: [
        ...mockProject.tasks,
        {
          id: 999,
          title: 'Nouvelle tâche TP6',
          priority: 'Haute',
          status: 'En attente',
          dueDate: '2026-12-20',
        },
      ],
    });

    fixture.detectChanges();
    expect(component.showTaskForm()).toBe(false);
    expect(projectService.projects()[0].tasks.length).toBe(3);
  });
});
