import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ProjectService } from '../../../../core/services/project.service';
import { Project } from '../../models/project.model';
import { ProjectCard } from '../project-card/project-card';
import { ProjectForm } from '../project-form/project-form';
import { ProjectList } from './project-list';

describe('ProjectList', () => {
  let component: ProjectList;
  let fixture: ComponentFixture<ProjectList>;
  let httpMock: HttpTestingController;
  let projectService: ProjectService;

  const initialProjects: Project[] = [
    {
      id: 1,
      name: 'Projet Alpha',
      description: 'Description Alpha',
      status: 'En cours',
      tasks: [
        {
          id: 10,
          title: 'Tâche Alpha 1',
          priority: 'Haute',
          status: 'En attente',
        },
        {
          id: 11,
          title: 'Tâche Alpha 2',
          priority: 'Basse',
          status: 'En cours',
        },
      ],
    },
    {
      id: 2,
      name: 'Projet Beta',
      description: 'Description Beta',
      status: 'En attente',
      tasks: [
        {
          id: 20,
          title: 'Tâche Beta 1',
          priority: 'Moyenne',
          status: 'En attente',
        },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectList],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    projectService = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(ProjectList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:3000/projects').flush(initialProjects);
    httpMock.match('http://localhost:3000/users').forEach((req) => req.flush([]));

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.match(() => true).forEach((req) => req.flush([]));
  });

  it('should create and expose singleton ProjectService instanceId', () => {
    expect(component).toBeTruthy();
    expect(component.projectServiceId).toBe(projectService.instanceId);
  });

  it('should update the relevant project and task status immutably on taskStatusChange', () => {
    component.onTaskStatusChange({
      projectId: 1,
      taskId: 10,
      newStatus: 'En cours',
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});

    const updatedProjectAlpha = component.projects().find((p) => p.id === 1);
    expect(updatedProjectAlpha).toBeDefined();
    expect(updatedProjectAlpha!.tasks.find((t) => t.id === 10)?.status).toBe('En cours');
    expect(updatedProjectAlpha!.tasks.find((t) => t.id === 11)?.status).toBe('En cours');

    const projectBeta = component.projects().find((p) => p.id === 2);
    expect(projectBeta?.tasks[0].status).toBe('En attente');
  });

  it('should update selectedProject and RecentProjectsService when a project is opened', () => {
    component.onProjectSelected(initialProjects[0]);
    expect(component.selectedProject()?.id).toBe(1);
    expect(component.recentProjects().map((p) => p.id)).toEqual([1]);

    component.onTaskStatusChange({
      projectId: 1,
      taskId: 10,
      newStatus: 'Terminé',
    });

    httpMock.expectOne('http://localhost:3000/projects/1').flush({});

    expect(
      component.selectedProject()?.tasks.find((t) => t.id === 10)?.status
    ).toBe('Terminé');
  });

  it('should filter projects based on searchTerm and display only matching project cards', async () => {
    component.searchTerm.set('Beta');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.filteredProjects().length).toBe(1);
    expect(component.filteredProjects()[0].name).toBe('Projet Beta');

    const projectCards = fixture.debugElement.queryAll(By.directive(ProjectCard));
    expect(projectCards.length).toBe(1);
    expect(projectCards[0].componentInstance.project().name).toBe('Projet Beta');
  });

  it('should remove a task from the specified project immutably on taskDelete', () => {
    component.onTaskDelete({
      projectId: 1,
      taskId: 10,
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});

    const projectAlpha = component.projects().find((p) => p.id === 1);
    expect(projectAlpha?.tasks.some((t) => t.id === 10)).toBe(false);
    expect(projectAlpha?.tasks.length).toBe(1);
    expect(projectAlpha?.tasks[0].id).toBe(11);
  });

  it('should delete a project via ProjectService and remove it from shared projects signal', () => {
    component.onProjectDelete(1);

    const delReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({});

    expect(component.projects().some((p) => p.id === 1)).toBe(false);
    expect(projectService.projects().some((p) => p.id === 1)).toBe(false);
  });

  it('should open ProjectForm via "Nouveau projet" button and add project via HTTP POST', () => {
    const newBtn = fixture.debugElement.query(By.css('.new-project-btn'));
    expect(newBtn).toBeTruthy();
    newBtn.nativeElement.click();
    fixture.detectChanges();

    expect(component.showProjectForm()).toBe(true);
    expect(fixture.debugElement.query(By.directive(ProjectForm))).toBeTruthy();

    component.onProjectFormSubmit({
      id: 0,
      name: 'Projet Créé TP6',
      description: 'Description complète de test',
      status: 'En attente',
      startDate: '2026-12-15',
      budget: 7500,
      tasks: [],
    });

    const postReq = httpMock.expectOne('http://localhost:3000/projects');
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      id: 'ab12',
      name: 'Projet Créé TP6',
      description: 'Description complète de test',
      status: 'En attente',
      startDate: '2026-12-15',
      budget: 7500,
      tasks: [],
    });

    fixture.detectChanges();
    expect(component.showProjectForm()).toBe(false);
    expect(component.projects().length).toBe(3);
  });

  it('should open ProjectForm prefilled on projectEdit and update via HTTP PATCH', () => {
    component.onProjectEdit(initialProjects[0]);
    fixture.detectChanges();

    expect(component.showProjectForm()).toBe(true);
    expect(component.editingProject()?.id).toBe(1);

    component.onProjectFormSubmit({
      ...initialProjects[0],
      name: 'Projet Alpha Édité',
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({
      ...initialProjects[0],
      name: 'Projet Alpha Édité',
    });

    fixture.detectChanges();
    expect(component.showProjectForm()).toBe(false);
    expect(component.projects().find((p) => p.id === 1)?.name).toBe('Projet Alpha Édité');
  });
});
