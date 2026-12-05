import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { UserService } from '../../../../core/services/user.service';
import {
  completedTaskDueDateGroupValidator,
  futureOrTodayDateValidator,
  noWhitespaceOnlyValidator,
} from '../../../../shared/validators/task.validators';
import {
  Task,
  TaskPriority,
  TaskStatus,
} from '../../../projects/models/task.model';

/**
 * Formulaire réactif pour la création et la modification d'une tâche (TP 6 - Partie 3, 4 & 7)
 */
@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.html',
  styleUrl: './task-form.css',
})
export class TaskForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);

  readonly taskToEdit = input<Task | null>(null);
  readonly isSubmitting = input<boolean>(false);
  readonly submitError = input<string | null>(null);
  readonly submitSuccess = input<string | null>(null);

  readonly taskSubmit = output<Task>();
  readonly cancelled = output<void>();

  readonly users = this.userService.users;
  readonly loadingUsers = this.userService.loading;
  readonly isEditMode = computed(() => this.taskToEdit() !== null);

  readonly priorities: readonly TaskPriority[] = ['Haute', 'Moyenne', 'Basse'];
  readonly statuses: readonly TaskStatus[] = ['En attente', 'En cours', 'Terminé'];

  readonly taskForm: FormGroup = this.fb.group(
    {
      title: [
        '',
        [Validators.required, Validators.minLength(3), noWhitespaceOnlyValidator],
      ],
      description: ['', [Validators.maxLength(200)]],
      priority: ['Moyenne' as TaskPriority, [Validators.required]],
      status: ['En attente' as TaskStatus, [Validators.required]],
      dueDate: ['', [Validators.required, futureOrTodayDateValidator]],
      assigneeId: [null as number | null],
    },
    { validators: [completedTaskDueDateGroupValidator] }
  );

  constructor() {
    effect(() => {
      const existing = this.taskToEdit();
      if (existing) {
        this.taskForm.patchValue({
          title: existing.title,
          description: existing.description ?? '',
          priority: existing.priority,
          status: existing.status,
          dueDate: existing.dueDate ?? '',
          assigneeId: existing.assigneeId ?? null,
        });
        this.taskForm.markAsPristine();
        this.taskForm.markAsUntouched();
      } else {
        this.resetToDefaults();
      }
    });
  }

  ngOnInit(): void {
    this.userService.loadUsers();
  }

  isFieldInvalid(controlName: string): boolean {
    const ctrl = this.taskForm.get(controlName);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  isFieldValid(controlName: string): boolean {
    const ctrl = this.taskForm.get(controlName);
    return !!ctrl && ctrl.valid && (ctrl.touched || ctrl.dirty);
  }

  getErrorMessage(controlName: string): string | null {
    const ctrl = this.taskForm.get(controlName);
    if (!ctrl || !ctrl.errors || !(ctrl.touched || ctrl.dirty)) {
      return null;
    }

    if (ctrl.hasError('required')) {
      return 'Ce champ est obligatoire.';
    }
    if (ctrl.hasError('whitespaceOnly')) {
      return 'Le titre ne peut pas contenir uniquement des espaces.';
    }
    if (ctrl.hasError('minlength')) {
      const reqLen = ctrl.getError('minlength')?.requiredLength ?? 3;
      return `Minimum ${reqLen} caractères requis.`;
    }
    if (ctrl.hasError('maxlength')) {
      const reqLen = ctrl.getError('maxlength')?.requiredLength ?? 200;
      return `Maximum ${reqLen} caractères autorisés.`;
    }
    if (ctrl.hasError('pastDate')) {
      return "La date d'échéance doit être aujourd'hui ou dans le futur.";
    }

    return null;
  }

  onSubmit(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const raw = this.taskForm.getRawValue();
    console.log('[TaskForm] Valeurs soumises :', raw);

    const existing = this.taskToEdit();
    const trimmedDesc = String(raw.description ?? '').trim();
    const parsedAssignee =
      raw.assigneeId !== null &&
      raw.assigneeId !== undefined &&
      raw.assigneeId !== ''
        ? Number(raw.assigneeId)
        : undefined;

    const payload: Task = {
      id: existing ? existing.id : Date.now(),
      title: String(raw.title ?? '').trim(),
      priority: raw.priority as TaskPriority,
      status: raw.status as TaskStatus,
      dueDate: String(raw.dueDate ?? '').trim(),
      ...(trimmedDesc ? { description: trimmedDesc } : {}),
      ...(parsedAssignee !== undefined && !Number.isNaN(parsedAssignee)
        ? { assigneeId: parsedAssignee }
        : {}),
    };

    this.taskSubmit.emit(payload);

    if (!existing) {
      this.resetToDefaults();
    }
  }

  onCancel(): void {
    this.resetToDefaults();
    this.cancelled.emit();
  }

  resetToDefaults(): void {
    this.taskForm.reset({
      title: '',
      description: '',
      priority: 'Moyenne',
      status: 'En attente',
      dueDate: '',
      assigneeId: null,
    });
    this.taskForm.markAsPristine();
    this.taskForm.markAsUntouched();
  }
}
