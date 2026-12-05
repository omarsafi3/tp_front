import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TaskForm } from './task-form';
import { Task } from '../../../projects/models/task.model';

function getFutureDateIso(daysAhead = 7): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('TaskForm (TP 6 - Partie 3 & 4)', () => {
  let fixture: ComponentFixture<TaskForm>;
  let component: TaskForm;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskForm);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    // Répond à l'appel initial de UserService.loadUsers()
    const pendingUsers = httpMock.match('http://localhost:3000/users');
    for (const req of pendingUsers) {
      req.flush([
        {
          id: 1,
          name: 'Amira Ben Salah',
          email: 'amira@taskflow.tn',
          role: 'Frontend',
          active: true,
        },
      ]);
    }
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait initialiser les valeurs par défaut et être invalide à vide', () => {
    expect(component).toBeTruthy();
    expect(component.taskForm.get('priority')?.value).toBe('Moyenne');
    expect(component.taskForm.get('status')?.value).toBe('En attente');
    expect(component.taskForm.invalid).toBe(true);
  });

  it('devrait valider le titre contre les espaces uniquement (noWhitespaceOnlyValidator)', () => {
    const titleCtrl = component.taskForm.get('title')!;
    titleCtrl.setValue('   ');
    titleCtrl.markAsTouched();
    fixture.detectChanges();

    expect(titleCtrl.hasError('whitespaceOnly')).toBe(true);
    const errEl = fixture.nativeElement.querySelector('.task-error-title');
    expect(errEl?.textContent).toContain('espaces');
  });

  it('devrait rejeter une date antérieure à aujourd’hui (futureOrTodayDateValidator)', () => {
    const dueCtrl = component.taskForm.get('dueDate')!;
    dueCtrl.setValue('2020-01-01');
    dueCtrl.markAsTouched();
    fixture.detectChanges();

    expect(dueCtrl.hasError('pastDate')).toBe(true);
  });

  it('devrait détecter une tâche Terminé sans date d’échéance (completedTaskDueDateGroupValidator)', () => {
    component.taskForm.patchValue({
      title: 'Tâche terminée',
      status: 'Terminé',
      dueDate: '',
    });
    component.taskForm.markAsTouched();
    fixture.detectChanges();

    expect(component.taskForm.hasError('completedWithoutDueDate')).toBe(true);
    expect(fixture.nativeElement.querySelector('.task-group-error')).toBeTruthy();
  });

  it('devrait émettre taskSubmit et réinitialiser le formulaire après création valide', () => {
    const emitted: Task[] = [];
    component.taskSubmit.subscribe((t) => emitted.push(t));

    const futureDate = getFutureDateIso(10);
    component.taskForm.patchValue({
      title: 'Déployer le backend',
      description: 'Configurer json-server en prod',
      priority: 'Haute',
      status: 'En cours',
      dueDate: futureDate,
      assigneeId: 1,
    });
    fixture.detectChanges();

    expect(component.taskForm.valid).toBe(true);

    component.onSubmit();
    fixture.detectChanges();

    expect(emitted.length).toBe(1);
    expect(emitted[0].title).toBe('Déployer le backend');
    expect(emitted[0].priority).toBe('Haute');
    expect(emitted[0].assigneeId).toBe(1);
    expect(component.taskForm.get('title')?.value).toBe('');
    expect(component.taskForm.get('priority')?.value).toBe('Moyenne');
  });

  it('devrait pré-remplir le formulaire en mode édition sans muter l’objet d’entrée', () => {
    const futureDate = getFutureDateIso(14);
    const existingTask: Task = {
      id: 42,
      title: 'Tâche existante',
      description: 'Description initiale',
      priority: 'Basse',
      status: 'En cours',
      dueDate: futureDate,
      assigneeId: 1,
    };

    fixture.componentRef.setInput('taskToEdit', existingTask);
    fixture.detectChanges();

    expect(component.isEditMode()).toBe(true);
    expect(component.taskForm.get('title')?.value).toBe('Tâche existante');

    const emitted: Task[] = [];
    component.taskSubmit.subscribe((t) => emitted.push(t));

    component.taskForm.patchValue({ title: 'Tâche modifiée' });
    component.onSubmit();

    expect(emitted.length).toBe(1);
    expect(emitted[0].id).toBe(42);
    expect(emitted[0].title).toBe('Tâche modifiée');
    expect(existingTask.title).toBe('Tâche existante');
  });
});
