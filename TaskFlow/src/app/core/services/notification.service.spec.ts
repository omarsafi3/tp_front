import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
    service.clear();
  });

  it('should add and dismiss notifications reactively', () => {
    service.success('Action réussie', 0);
    service.error('Erreur critique', 0);

    expect(service.notifications().length).toBe(2);
    expect(service.notifications()[0].type).toBe('success');
    expect(service.notifications()[1].type).toBe('error');

    const firstId = service.notifications()[0].id;
    service.dismiss(firstId);
    expect(service.notifications().length).toBe(1);
    expect(service.notifications()[0].message).toBe('Erreur critique');
  });
});
