import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProjectService } from '../../../../core/services/project.service';
import { PROJECTS } from '../../../projects/data/projects.data';
import { ProjectList } from '../../../projects/components/project-list/project-list';
import { USERS } from '../../data/users.data';
import { UserList } from './user-list';

describe('UserList', () => {
  let component: UserList;
  let fixture: ComponentFixture<UserList>;
  let projectService: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserList, ProjectList],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    projectService = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(UserList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('http://localhost:3000/users').flush(USERS);
    httpMock.expectOne('http://localhost:3000/projects').flush(PROJECTS);

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.match(() => true).forEach((req) => req.flush({}));
  });

  it('should create and share exact same ProjectService instanceId with ProjectList', () => {
    expect(component).toBeTruthy();
    const projectListFixture = TestBed.createComponent(ProjectList);
    expect(component.projectServiceId).toBe(
      projectListFixture.componentInstance.projectServiceId
    );
    expect(component.projectServiceId).toBe(projectService.instanceId);
  });

  it('should immediately reflect deleted project from ProjectService without sync code', () => {
    expect(component.projects().some((p) => p.id === 1)).toBe(true);

    projectService.deleteProject(1).subscribe();
    httpMock.expectOne('http://localhost:3000/projects/1').flush({});

    expect(component.projects().some((p) => p.id === 1)).toBe(false);
  });

  it('should update task status immutably via shared ProjectService', () => {
    component.onTaskStatusChange({
      projectId: 1,
      taskId: 3,
      newStatus: 'Terminé',
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});

    const project1 = component.projects().find((p) => p.id === 1);
    expect(project1?.tasks.find((t) => t.id === 3)?.status).toBe('Terminé');
  });

  it('should delete task immutably via shared ProjectService', () => {
    const initialCount = component.projects().find((p) => p.id === 2)!.tasks.length;
    component.onTaskDelete({
      projectId: 2,
      taskId: 8,
    });

    const patchReq = httpMock.expectOne('http://localhost:3000/projects/2');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({});

    const project2 = component.projects().find((p) => p.id === 2)!;
    expect(project2.tasks.length).toBe(initialCount - 1);
    expect(project2.tasks.some((t) => t.id === 8)).toBe(false);
  });
});
