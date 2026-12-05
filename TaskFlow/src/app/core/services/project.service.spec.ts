import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PROJECTS } from '../../features/projects/data/projects.data';
import { ProjectService } from './project.service';

describe('ProjectService', () => {
  let service: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created as a singleton with a non-empty instanceId', () => {
    expect(service).toBeTruthy();
    expect(service.instanceId.length).toBeGreaterThan(0);

    const secondInjection = TestBed.inject(ProjectService);
    expect(secondInjection.instanceId).toBe(service.instanceId);
    expect(secondInjection).toBe(service);
  });

  it('should fetch projects via HTTP, normalize ids and manage loading signal', async () => {
    expect(service.loading()).toBe(false);

    const promise = firstValueFrom(service.getProjects());
    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne('http://localhost:3000/projects');
    expect(req.request.method).toBe('GET');

    // Simule json-server v1 renvoyant id sous forme de chaîne
    req.flush(
      PROJECTS.map((p) => ({
        ...p,
        id: String(p.id),
      }))
    );

    const result = await promise;
    expect(result.length).toBe(PROJECTS.length);
    expect(result[0].id).toBe(1);
    expect(service.projects().length).toBe(PROJECTS.length);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('should set error signal and stop loading on HTTP error', async () => {
    const promise = firstValueFrom(service.getProjects());

    const req = httpMock.expectOne('http://localhost:3000/projects');
    req.error(new ProgressEvent('error'));

    const result = await promise;
    expect(result).toEqual([]);
    expect(service.loading()).toBe(false);
    expect(service.error()).toContain('json-server');
  });

  it('should delete a project via HTTP DELETE and remove it from shared projects signal', async () => {
    const loadPromise = firstValueFrom(service.getProjects());
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);
    await loadPromise;

    const deletePromise = firstValueFrom(service.deleteProject(1));
    expect(service.projects().some((p) => p.id === 1)).toBe(false);

    const delReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({});

    await deletePromise;
    expect(service.projects().length).toBe(PROJECTS.length - 1);
  });

  it('should update task status immutably and PATCH json-server', async () => {
    const loadPromise = firstValueFrom(service.getProjects());
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);
    await loadPromise;

    service.updateTaskStatus(1, 3, 'Terminé');

    const updatedTask = service
      .projects()
      .find((p) => p.id === 1)
      ?.tasks.find((t) => t.id === 3);
    expect(updatedTask?.status).toBe('Terminé');

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});
  });

  it('should add a new project via HTTP POST and update projects signal immutably', async () => {
    const loadPromise = firstValueFrom(service.getProjects());
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);
    await loadPromise;

    const initialCount = service.projects().length;
    const addPromise = firstValueFrom(
      service.addProject({
        id: 99,
        name: 'Nouveau Projet TP6',
        description: 'Description détaillée du projet TP6',
        status: 'En attente',
        startDate: '2026-12-10',
        budget: 5000,
        tasks: [],
      })
    );

    expect(service.saving()).toBe(true);

    const postReq = httpMock.expectOne('http://localhost:3000/projects');
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      id: 'f39a',
      name: 'Nouveau Projet TP6',
      description: 'Description détaillée du projet TP6',
      status: 'En attente',
      startDate: '2026-12-10',
      budget: 5000,
      tasks: [],
    });

    const created = await addPromise;
    expect(service.saving()).toBe(false);
    expect(created.name).toBe('Nouveau Projet TP6');
    expect(service.projects().length).toBe(initialCount + 1);
  });

  it('should update an existing project via HTTP PATCH without mutating others', async () => {
    const loadPromise = firstValueFrom(service.getProjects());
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);
    await loadPromise;

    const patchPromise = firstValueFrom(
      service.updateProject(1, {
        ...PROJECTS[0],
        name: 'Projet 1 Modifié',
      })
    );

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({
      ...PROJECTS[0],
      id: '1',
      name: 'Projet 1 Modifié',
    });

    const updated = await patchPromise;
    expect(updated.id).toBe(1);
    expect(updated.name).toBe('Projet 1 Modifié');
    expect(service.projects().find((p) => p.id === 1)?.name).toBe('Projet 1 Modifié');
  });
});
