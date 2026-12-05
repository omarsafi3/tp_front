import { FormControl, FormGroup } from '@angular/forms';
import {
  completedTaskDueDateGroupValidator,
  futureOrTodayDateValidator,
  noWhitespaceOnlyValidator,
} from './task.validators';

describe('Task Custom Validators', () => {
  describe('noWhitespaceOnlyValidator', () => {
    it('should accept normal non-blank title', () => {
      const ctrl = new FormControl('Développer la page d’accueil', [
        noWhitespaceOnlyValidator,
      ]);
      expect(ctrl.errors).toBeNull();
    });

    it('should reject whitespace-only strings', () => {
      const ctrl = new FormControl('     ', [noWhitespaceOnlyValidator]);
      expect(ctrl.errors).toEqual({ whitespaceOnly: true });
    });

    it('should ignore empty string so Validators.required handles it', () => {
      const ctrl = new FormControl('', [noWhitespaceOnlyValidator]);
      expect(ctrl.errors).toBeNull();
    });
  });

  describe('futureOrTodayDateValidator', () => {
    const formatLocalDate = (date: Date): string => {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    };

    it('should accept today and future dates', () => {
      const today = new Date();
      const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

      expect(
        new FormControl(formatLocalDate(today), [futureOrTodayDateValidator]).errors
      ).toBeNull();
      expect(
        new FormControl(formatLocalDate(tomorrow), [futureOrTodayDateValidator]).errors
      ).toBeNull();
    });

    it('should return pastDate error for yesterday or earlier dates', () => {
      const now = new Date();
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

      const ctrl = new FormControl(formatLocalDate(yesterday), [
        futureOrTodayDateValidator,
      ]);
      expect(ctrl.errors).toEqual({ pastDate: true });
    });
  });

  describe('completedTaskDueDateGroupValidator', () => {
    it('should fail when status is "Terminé" without dueDate', () => {
      const group = new FormGroup(
        {
          status: new FormControl('Terminé'),
          dueDate: new FormControl(''),
        },
        { validators: completedTaskDueDateGroupValidator }
      );
      expect(group.errors).toEqual({ completedWithoutDueDate: true });
    });

    it('should pass when status is "Terminé" and dueDate is provided', () => {
      const group = new FormGroup(
        {
          status: new FormControl('Terminé'),
          dueDate: new FormControl('2027-01-15'),
        },
        { validators: completedTaskDueDateGroupValidator }
      );
      expect(group.errors).toBeNull();
    });

    it('should pass when status is "En cours" even without dueDate', () => {
      const group = new FormGroup(
        {
          status: new FormControl('En cours'),
          dueDate: new FormControl(''),
        },
        { validators: completedTaskDueDateGroupValidator }
      );
      expect(group.errors).toBeNull();
    });
  });
});
