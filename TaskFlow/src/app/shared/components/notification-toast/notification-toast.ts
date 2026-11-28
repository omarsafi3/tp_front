import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  NotificationService,
  NotificationType,
} from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification-toast.html',
  styleUrl: './notification-toast.css',
})
export class NotificationToast {
  readonly notificationService = inject(NotificationService);

  getTypeClass(type: NotificationType): string {
    switch (type) {
      case 'success':
        return 'bg-zinc-900 text-zinc-50 border-emerald-500/40';
      case 'warning':
        return 'bg-zinc-900 text-zinc-50 border-amber-500/40';
      case 'error':
        return 'bg-zinc-900 text-zinc-50 border-rose-500/50';
      case 'info':
      default:
        return 'bg-zinc-900 text-zinc-50 border-zinc-700';
    }
  }

  getDotClass(type: NotificationType): string {
    switch (type) {
      case 'success':
        return 'bg-emerald-400';
      case 'warning':
        return 'bg-amber-400';
      case 'error':
        return 'bg-rose-400';
      case 'info':
      default:
        return 'bg-orange-400';
    }
  }
}
