import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Project } from '../../models/project.model';
import { ProjectForm } from './project-form';

describe('ProjectForm', () => {
  let component: ProjectForm;
  let fixture: ComponentFixture<ProjectForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectForm],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create and disable submit button when form is empty/invalid', () => {
    expect(component).toBeTruthy();
    const submitBtn = fixture.debugElement.query(By.css('.project-submit-btn'))
      .nativeElement as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(submitBtn.textContent?.trim()).toBe('Ajouter le projet');
  });

  it('should prefill fields and show "Modifier le projet" when projectToEdit is provided', async () => {
    const project: Project = {
      id: 7,
      name: 'Refonte API',
      description: 'Migration complète des endpoints REST.',
      status: 'En cours',
      startDate: '2026-10-15',
      budget: 9500,
      tasks: [],
    };

    fixture.componentRef.setInput('projectToEdit', project);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.isEditMode()).toBe(true);
    expect(component.projectModel.name).toBe('Refonte API');
    expect(component.projectModel.budget).toBe(9500);

    const submitBtn = fixture.debugElement.query(By.css('.project-submit-btn'))
      .nativeElement as HTMLButtonElement;
    expect(submitBtn.textContent?.trim()).toBe('Modifier le projet');
    expect(submitBtn.disabled).toBe(false);
  });

  it('should show validation errors when invalid fields are touched and emit project on valid submit', async () => {
    const nameInput = fixture.debugElement.query(By.css('#project-name'))
      .nativeElement as HTMLInputElement;
    nameInput.value = 'ab';
    nameInput.dispatchEvent(new Event('input'));
    nameInput.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Le nom doit contenir au moins 3 caractères.'
    );

    let emitted: Project | null = null;
    component.projectSubmit.subscribe((proj) => {
      emitted = proj;
    });

    const descEl = fixture.debugElement.query(By.css('#project-description'))
      .nativeElement as HTMLTextAreaElement;
    const statusEl = fixture.debugElement.query(By.css('#project-status'))
      .nativeElement as HTMLSelectElement;
    const dateEl = fixture.debugElement.query(By.css('#project-start-date'))
      .nativeElement as HTMLInputElement;
    const budgetEl = fixture.debugElement.query(By.css('#project-budget'))
      .nativeElement as HTMLInputElement;

    nameInput.value = 'Nouveau Portail';
    nameInput.dispatchEvent(new Event('input'));

    descEl.value = 'Description complète de plus de dix caractères.';
    descEl.dispatchEvent(new Event('input'));

    statusEl.value = 'En cours';
    statusEl.dispatchEvent(new Event('change'));

    dateEl.value = '2026-12-10';
    dateEl.dispatchEvent(new Event('input'));

    budgetEl.value = '5000';
    budgetEl.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const submitBtn = fixture.debugElement.query(By.css('.project-submit-btn'))
      .nativeElement as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);

    const formEl = fixture.debugElement.query(By.css('form'));
    formEl.triggerEventHandler('ngSubmit', null);
    fixture.detectChanges();

    expect(emitted).toBeTruthy();
    expect(emitted!.name).toBe('Nouveau Portail');
    expect(emitted!.budget).toBe(5000);
    // resetForm() réinitialise le formulaire après soumission réussie
    expect(component.projectModel.name).toBe('');
  });
});
