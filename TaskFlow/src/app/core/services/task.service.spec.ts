import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PROJECTS } from '../../features/projects/data/projects.data';
import { Task } from '../../features/projects/models/task.model';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';

describe('TaskService (TP 6 - Partie 6)', () => {
  let taskService: TaskService;
  let projectService: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    taskService = TestBed.inject(TaskService);
    projectService = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);

    const loadPromise = firstValueFrom(projectService.getProjects());
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);
    await loadPromise;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait ajouter une tâche via HTTP PATCH et mettre à jour le Signal des projets de façon immuable', async () => {
    const beforeTasks = projectService.projects()[0].tasks;
    const newTask: Task = {
      id: 0,
      title: 'Nouvelle tâche HTTP',
      priority: 'Haute',
      status: 'En attente',
      dueDate: '2026-12-20',
      description: 'Test unitaire ajout tâche',
    };

    const addPromise = firstValueFrom(taskService.addTask(1, newTask));
    expect(taskService.saving()).toBe(true);

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body.tasks.length).toBe(beforeTasks.length + 1);

    patchReq.flush({
      ...PROJECTS[0],
      tasks: patchReq.request.body.tasks,
    });

    const updatedProject = await addPromise;
    expect(taskService.saving()).toBe(false);
    expect(taskService.error()).toBeNull();
    expect(updatedProject.tasks.length).toBe(beforeTasks.length + 1);
    expect(
      projectService
        .projects()
        .find((p) => p.id === 1)
        ?.tasks.some((t) => t.title === 'Nouvelle tâche HTTP')
    ).toBe(true);
  });

  it('devrait modifier une tâche existante via HTTP PATCH sans muter les autres projets', async () => {
    const existingTask = PROJECTS[0].tasks[0];
    const editedTask: Task = {
      ...existingTask,
      title: 'Tâche modifiée HTTP',
      status: 'Terminé',
    };

    const updatePromise = firstValueFrom(
      taskService.updateTask(existingTask.id, editedTask, 1)
    );
    expect(taskService.saving()).toBe(true);

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');

    patchReq.flush({
      ...PROJECTS[0],
      tasks: patchReq.request.body.tasks,
    });

    const updatedProject = await updatePromise;
    expect(taskService.saving()).toBe(false);
    expect(
      updatedProject.tasks.find((t) => t.id === existingTask.id)?.title
    ).toBe('Tâche modifiée HTTP');
    expect(
      projectService
        .projects()
        .find((p) => p.id === 1)
        ?.tasks.find((t) => t.id === existingTask.id)?.status
    ).toBe('Terminé');
  });

  it('devrait capturer les erreurs HTTP via catchError et exposer le Signal error', async () => {
    const newTask: Task = {
      id: 0,
      title: 'Tâche en erreur',
      priority: 'Moyenne',
      status: 'En attente',
    };

    const addPromise = firstValueFrom(taskService.addTask(1, newTask)).catch(
      (err) => err
    );

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    patchReq.error(new ProgressEvent('error'));

    const errResult = await addPromise;
    expect(errResult).toBeInstanceOf(Error);
    expect(taskService.saving()).toBe(false);
    expect(taskService.error()).toContain('Impossible');
  });
});
