import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { USERS } from '../../features/users/data/users.data';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created with an instanceId singleton', () => {
    expect(service).toBeTruthy();
    expect(service.instanceId.length).toBeGreaterThan(0);
    expect(TestBed.inject(UserService)).toBe(service);
  });

  it('should return all users from HTTP with getUsers() and manage loading signal', async () => {
    const usersPromise = firstValueFrom(service.getUsers());
    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne('http://localhost:3000/users');
    expect(req.request.method).toBe('GET');
    req.flush(USERS);

    const users = await usersPromise;
    expect(users).toEqual(USERS);
    expect(service.users()).toEqual(USERS);
    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
  });

  it('should set error signal when getUsers() fails', async () => {
    const usersPromise = firstValueFrom(service.getUsers());
    httpMock.expectOne('http://localhost:3000/users').error(new ProgressEvent('error'));

    const users = await usersPromise;
    expect(users).toEqual([]);
    expect(service.loading()).toBe(false);
    expect(service.error()).toContain('json-server');
  });

  it('should find user by id with getUserById() via HTTP', async () => {
    const userPromise = firstValueFrom(service.getUserById(1));

    const req = httpMock.expectOne('http://localhost:3000/users/1');
    expect(req.request.method).toBe('GET');
    req.flush(USERS[0]);

    const user = await userPromise;
    expect(user).toBeDefined();
    expect(user?.id).toBe(1);
    expect(user?.name).toBe('Amira Ben Salah');
  });

  it('should return undefined when user id does not exist with getUserById()', async () => {
    const userPromise = firstValueFrom(service.getUserById(99999));

    const req = httpMock.expectOne('http://localhost:3000/users/99999');
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });

    const user = await userPromise;
    expect(user).toBeUndefined();
  });

  it('should return user name or "Non assigné" with getUserNameById()', async () => {
    const usersPromise = firstValueFrom(service.getUsers());
    httpMock.expectOne('http://localhost:3000/users').flush(USERS);
    await usersPromise;

    expect(service.getUserNameById(1)).toBe('Amira Ben Salah');
    expect(service.getUserNameById(undefined)).toBe('Non assigné');
    expect(service.getUserNameById(99999)).toBe('Non assigné');
  });
});
