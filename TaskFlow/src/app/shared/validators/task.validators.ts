import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Partie 4.1 : Vérifie que la valeur saisie ne contient pas uniquement des espaces.
 * Note : les valeurs vides sont gérées par Validators.required.
 */
export const noWhitespaceOnlyValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value;
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  return value.trim().length === 0 ? { whitespaceOnly: true } : null;
};

/**
 * Partie 4.2 : Vérifie que la date d'échéance d'une tâche est supérieure ou égale à la date du jour.
 */
export const futureOrTodayDateValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const raw = control.value;
  if (!raw || typeof raw !== 'string') {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  let targetDate: Date;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const [year, month, day] = trimmed.split('T')[0].split('-').map(Number);
    targetDate = new Date(year, month - 1, day);
  } else {
    const parsed = new Date(trimmed);
    if (isNaN(parsed.getTime())) {
      return null;
    }
    targetDate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return targetDate.getTime() < today.getTime() ? { pastDate: true } : null;
};

/**
 * Partie 4.3 : Validation de groupe entre les champs « status » et « dueDate ».
 * Si le statut est « Terminé », la date d'échéance doit obligatoirement être renseignée.
 */
export const completedTaskDueDateGroupValidator: ValidatorFn = (
  group: AbstractControl
): ValidationErrors | null => {
  const status = group.get('status')?.value;
  const dueDate = group.get('dueDate')?.value;

  if (status === 'Terminé' && (!dueDate || String(dueDate).trim() === '')) {
    return { completedWithoutDueDate: true };
  }

  return null;
};
