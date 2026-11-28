import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  tap,
} from 'rxjs';
import { User } from '../../features/users/models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/users';

  // Partie 1.1 : Identifiant aléatoire pour vérifier le singleton via l'injection de dépendances
  readonly instanceId: string = Math.random().toString(36).substring(2, 8).toUpperCase();

  // État partagé des utilisateurs dans le service singleton
  private readonly _users = signal<User[]>([]);
  readonly users = this._users.asReadonly();

  // Partie 2.7 : Signals pour le chargement et les erreurs HTTP
  private readonly _loading = signal<boolean>(false);
  readonly loading = this._loading.asReadonly();

  private readonly _error = signal<string | null>(null);
  readonly error = this._error.asReadonly();

  private hasLoaded = false;
  private inFlight$: Observable<User[]> | null = null;

  constructor() {
    // Partie 1.1 & 1.2 : Affiché une seule fois dans la console grâce au singleton root
    console.log(`[UserService] Instance créée — ID : ${this.instanceId}`);
  }

  /**
   * Retourne la liste complète des utilisateurs via HTTP (json-server)
   */
  getUsers(): Observable<User[]> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<User[]>(this.apiUrl).pipe(
      map((users) => users.map((user) => this.normalizeUser(user))),
      tap((users) => {
        this._users.set(users);
        this.hasLoaded = true;
      }),
      catchError(() => {
        this._error.set(
          'Impossible de charger les utilisateurs. Vérifiez que json-server est démarré (npm run api).'
        );
        return of([] as User[]);
      }),
      finalize(() => this._loading.set(false))
    );
  }

  /**
   * Évite les appels HTTP redondants lorsque plusieurs composants TaskList/UserList demandent les utilisateurs
   */
  loadUsers(force = false): void {
    if ((this.hasLoaded && !force) || (this.inFlight$ && !force)) {
      return;
    }

    this.inFlight$ = this.getUsers().pipe(
      finalize(() => {
        this.inFlight$ = null;
      }),
      shareReplay(1)
    );
    this.inFlight$.subscribe();
  }

  /**
   * Retrouve un utilisateur par son identifiant via HTTP GET /users/:id
   * @param id Identifiant numérique de l'utilisateur
   */
  getUserById(id: number): Observable<User | undefined> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<User>(`${this.apiUrl}/${id}`).pipe(
      map((user) => this.normalizeUser(user)),
      catchError(() => of(undefined)),
      finalize(() => this._loading.set(false))
    );
  }

  /**
   * Retourne le nom de l'utilisateur ou 'Non assigné' si id absent ou non trouvé
   * @param id Identifiant optionnel de l'utilisateur
   */
  getUserNameById(id?: number): string {
    if (!id) {
      return 'Non assigné';
    }
    const normalizedId = Number(id);
    const user = this._users().find((u) => Number(u.id) === normalizedId);
    return user ? user.name : 'Non assigné';
  }

  private normalizeUser(user: User): User {
    const numericId = Number(user.id);
    return {
      ...user,
      id: Number.isNaN(numericId) ? user.id : numericId,
    };
  }
}
