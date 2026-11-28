import { Component, signal } from '@angular/core';
import { ProjectList } from './features/projects/components/project-list/project-list';
import { UserList } from './features/users/components/user-list/user-list';
import { Header } from './shared/components/header/header';
import { NotificationToast } from './shared/components/notification-toast/notification-toast';
import { ViewMode } from './shared/components/view-toggle/view-toggle';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ProjectList, UserList, Header, NotificationToast],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('TaskFlow');
  readonly currentView = signal<ViewMode>('tasks');
  readonly favoritesOnlyFilter = signal<boolean>(false);

  onViewChange(view: ViewMode): void {
    this.currentView.set(view);
  }

  onFavoritesFilterToggle(): void {
    this.currentView.set('tasks');
    this.favoritesOnlyFilter.update((active) => !active);
  }
}
