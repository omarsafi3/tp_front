import { TestBed } from '@angular/core/testing';
import { Project } from '../../features/projects/models/project.model';
import { RecentProjectsService } from './recent-projects.service';

describe('RecentProjectsService', () => {
  let service: RecentProjectsService;

  const makeProject = (id: number): Project => ({
    id,
    name: `Projet ${id}`,
    description: `Description ${id}`,
    status: 'En cours',
    tasks: [],
  });

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RecentProjectsService);
  });

  it('should keep at most 5 recent projects without duplicates', () => {
    for (let i = 1; i <= 7; i++) {
      service.addProject(makeProject(i));
    }

    expect(service.recentProjects().length).toBe(5);
    expect(service.recentProjects().map((p) => p.id)).toEqual([7, 6, 5, 4, 3]);

    // Re-opening project 5 moves it to top without creating a duplicate
    service.addProject(makeProject(5));
    expect(service.recentProjects().length).toBe(5);
    expect(service.recentProjects().map((p) => p.id)).toEqual([5, 7, 6, 4, 3]);
  });

  it('should remove a project by id and support clear()', () => {
    service.addProject(makeProject(1));
    service.addProject(makeProject(2));

    service.removeProject(1);
    expect(service.recentProjects().map((p) => p.id)).toEqual([2]);

    service.clear();
    expect(service.recentProjects().length).toBe(0);
  });
});
