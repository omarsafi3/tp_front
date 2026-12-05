import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  effect,
  input,
  output,
} from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Project, ProjectStatus } from '../../models/project.model';

export interface ProjectFormModel {
  name: string;
  description: string;
  status: ProjectStatus | '';
  startDate: string;
  budget: number | null;
}

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-form.html',
  styleUrl: './project-form.css',
})
export class ProjectForm {
  // Mode modification : projet reçu en entrée sans mutation directe
  readonly projectToEdit = input<Project | null>(null);

  // États UI transmis par le parent lors de l'enregistrement HTTP (Partie 7)
  readonly isSubmitting = input<boolean>(false);
  readonly submitError = input<string | null>(null);
  readonly submitSuccess = input<string | null>(null);

  // Communication enfant -> parent
  readonly projectSubmit = output<Project>();
  readonly cancelled = output<void>();

  readonly availableStatuses: ProjectStatus[] = [
    'En attente',
    'En cours',
    'Terminé',
  ];

  readonly isEditMode = computed<boolean>(() => this.projectToEdit() !== null);

  // Modèle lié aux champs via [(ngModel)]
  projectModel: ProjectFormModel = this.createEmptyProject();

  constructor() {
    effect(() => {
      const existing = this.projectToEdit();
      if (existing) {
        this.projectModel = {
          name: existing.name,
          description: existing.description,
          status: existing.status,
          startDate: existing.startDate ?? '',
          budget: existing.budget ?? null,
        };
      } else {
        this.projectModel = this.createEmptyProject();
      }
    });
  }

  onSubmit(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const existing = this.projectToEdit();
    const submittedProject: Project = {
      id: existing ? existing.id : 0,
      name: this.projectModel.name.trim(),
      description: this.projectModel.description.trim(),
      status: (this.projectModel.status || 'En attente') as ProjectStatus,
      startDate: this.projectModel.startDate,
      budget: Number(this.projectModel.budget),
      tasks: existing ? existing.tasks.map((t) => ({ ...t })) : [],
    };

    console.log('[ProjectForm] Données soumises :', submittedProject);
    this.projectSubmit.emit(submittedProject);

    // Réinitialisation du formulaire après une soumission réussie (Partie 1.4)
    form.resetForm(this.createEmptyProject());
    this.projectModel = this.createEmptyProject();
  }

  onCancel(form: NgForm): void {
    form.resetForm(this.createEmptyProject());
    this.projectModel = this.createEmptyProject();
    this.cancelled.emit();
  }

  private createEmptyProject(): ProjectFormModel {
    return {
      name: '',
      description: '',
      status: '',
      startDate: '',
      budget: null,
    };
  }
}
