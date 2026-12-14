
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Subscription, interval, of } from 'rxjs';
import { startWith, switchMap, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements OnInit, OnDestroy {

  userName: string = '';
  userEmail: string = '';

  // Logged-in user role
  currentRole: string = '';

  currentLanguage: string =
    localStorage.getItem('language') || 'en';

  isAdmin: boolean = false;
  isSuperAdmin: boolean = false;
  isUser: boolean = false;

  pendingRequestCount: number = 0;

  private notificationSubscription?: Subscription;

  constructor(
    private router: Router,
    private http: HttpClient
  ) {
    this.loadUserDetails();
  }

  ngOnInit(): void {
    this.loadUserRole();
  }

  // ==========================================
  // LOAD USER DETAILS
  // ==========================================

  loadUserDetails(): void {
    const userData = localStorage.getItem('user');

    if (
      !userData ||
      userData === 'undefined' ||
      userData === 'null'
    ) {
      this.userName = 'User';
      this.userEmail = 'Email not available';
      return;
    }

    try {
      const user = JSON.parse(userData);

      this.userName = user?.name || 'User';
      this.userEmail =
        user?.email || 'Email not available';

    } catch (error) {
      console.error(
        'Invalid user data in localStorage:',
        error
      );

      this.userName = 'User';
      this.userEmail = 'Email not available';

      localStorage.removeItem('user');
    }
  }

  // ==========================================
  // LOAD USER ROLE
  // ==========================================

  loadUserRole(): void {
    const userData = localStorage.getItem('user');
    let role = localStorage.getItem('role') || '';

    if (userData) {
      try {
        const user = JSON.parse(userData);

        role = user?.role || role;

      } catch (error) {
        console.error(
          'Unable to read user role:',
          error
        );
      }
    }

    this.currentRole = role
      .trim()
      .replace(/^ROLE_/i, '')
      .toUpperCase();

    this.isAdmin = this.currentRole === 'ADMIN';

    this.isSuperAdmin =
      this.currentRole === 'SUPER_ADMIN';

    this.isUser = this.currentRole === 'USER';

    // Load pending approvals only for ADMIN
    if (this.isAdmin) {
      this.loadPendingRequestCount();
    }
  }

  // ==========================================
  // ROLE DISPLAY LABEL
  // ==========================================

  getRoleLabel(): string {
    switch (this.currentRole) {
      case 'SUPER_ADMIN':
        return 'SUPER ADMIN';

      case 'ADMIN':
        return 'ADMIN';

      case 'USER':
        return 'USER';

      default:
        return 'UNKNOWN ROLE';
    }
  }

  // ==========================================
  // ROLE CSS CLASS
  // ==========================================

  getRoleClass(): string {
    switch (this.currentRole) {
      case 'SUPER_ADMIN':
        return 'role-super-admin';

      case 'ADMIN':
        return 'role-admin';

      case 'USER':
        return 'role-user';

      default:
        return 'role-unknown';
    }
  }

  // ==========================================
  // PENDING APPROVAL NOTIFICATIONS
  // ==========================================

  loadPendingRequestCount(): void {

    // Prevent duplicate subscriptions
    this.notificationSubscription?.unsubscribe();

    this.notificationSubscription = interval(30000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.http.get<any[]>(
            `${environment.apiUrl}/admin/loan-approvals/pending`
          ).pipe(
            catchError(error => {
              console.error(
                'Failed to load pending approval requests:',
                error
              );

              return of(null);
            })
          )
        )
      )
      .subscribe(requests => {
        if (Array.isArray(requests)) {
          this.pendingRequestCount = requests.length;
        }
      });
  }

  // ==========================================
  // OPEN APPROVAL REQUESTS
  // ==========================================

  openApprovalRequests(): void {
    if (this.isAdmin) {
      this.router.navigate(['/approval-requests']);
    }
  }

  // ==========================================
  // CHANGE LANGUAGE
  // ==========================================

  changeLanguage(event: Event): void {
    const selectElement =
      event.target as HTMLSelectElement;

    const language = selectElement.value;

    this.currentLanguage = language;

    localStorage.setItem('language', language);

    window.location.reload();
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  logout(): void {
    this.notificationSubscription?.unsubscribe();

    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');

    this.router.navigate(['/login']);
  }

  // ==========================================
  // CLEANUP
  // ==========================================

  ngOnDestroy(): void {
    this.notificationSubscription?.unsubscribe();
  }
}
