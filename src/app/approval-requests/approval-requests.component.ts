
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

interface ApprovalRequest {
  id: number;
  requestType: string;
  status: string;
  loanId: number | null;
  requestData: string;
  requestedByUserId: number;
  requestedByName: string;
  cmrcId: number;
  createdAt: string;
  reviewedAt?: string;
  adminRemarks?: string;
  loanDetails?: any;
  repaymentDetails?: any;
  linkedLoanDetails?: any;
}

interface UserRegistrationRequest {
  id: number;
  name: string;
  email: string;
  cmrcId: number | null;
  cmrcName: string | null;
  district: string;
  taluka: string;
  accountNo: string;
  accountOpeningDate: string | null;
  role: string;
  accountStatus: string;
}

interface FundApprovalRequest {
  id: number;
  requestType?: string;
  status: string;
  requestData?: string | any;
  requestedByName?: string;
  requestedByUserId?: number;
  cmrcId?: number;
  createdAt?: string;

  transactionId?: number;
  transactionType?: string;
  category?: string;
  amount?: number | string;
  transactionDate?: string;
  remark?: string;
  voAlfName?: string;
  villageName?: string;

  [key: string]: any;
}

@Component({
  selector: 'app-approval-requests',
  templateUrl: './approval-requests.component.html',
  styleUrls: ['./approval-requests.component.css']
})
export class ApprovalRequestsComponent implements OnInit {

  // =========================================================
  // LOAN AND REPAYMENT APPROVALS
  // =========================================================

  requests: ApprovalRequest[] = [];
  loading = false;
  processingRequestId: number | null = null;
  errorMessage = '';
  successMessage = '';
  selectedRequest: ApprovalRequest | null = null;
  showDetailsPopup = false;

  private readonly apiUrl =
    '${environment.apiUrl}/admin/loan-approvals';

  // =========================================================
  // USER REGISTRATION APPROVALS
  // =========================================================

  pendingUsers: UserRegistrationRequest[] = [];
  loadingUsers = false;
  processingUserId: number | null = null;
  userErrorMessage = '';
  userSuccessMessage = '';

  private readonly userApprovalApiUrl =
    '${environment.apiUrl}/admin/users';

  // =========================================================
  // FUND RECEIPT / PAYMENT APPROVALS
  // =========================================================

  fundRequests: FundApprovalRequest[] = [];
  loadingFundRequests = false;
  processingFundRequestId: number | null = null;

  fundErrorMessage = '';
  fundSuccessMessage = '';

  selectedFundRequest: FundApprovalRequest | null = null;
  showFundDetailsPopup = false;

  private readonly fundApprovalApiUrl =
    '${environment.apiUrl}/fund-management/approvals';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadRequests();
    this.loadPendingUsers();
    this.loadFundRequests();
  }

  // =========================================================
  // REFRESH ALL APPROVAL SECTIONS
  // =========================================================

  refreshAll(): void {
    this.loadRequests();
    this.loadPendingUsers();
    this.loadFundRequests();
  }

  // =========================================================
  // LOAN / REPAYMENT REQUEST FILTERS
  // =========================================================

  get loanRequests(): ApprovalRequest[] {
    return this.requests.filter(
      request => !this.isRepaymentRequest(request)
    );
  }

  get repaymentRequests(): ApprovalRequest[] {
    return this.requests.filter(
      request => this.isRepaymentRequest(request)
    );
  }

  isRepaymentRequest(request: ApprovalRequest): boolean {
    const type = (request.requestType || '').trim().toUpperCase();

    return [
      'PAY_EMI',
      'EDIT_EMI',
      'EDIT_PAID_EMI',
      'REPAYMENT',
      'REPAYMENT_PAY',
      'REPAYMENT_EDIT'
    ].includes(type);
  }

  isEditPaymentRequest(request: ApprovalRequest): boolean {
    const type = (request.requestType || '').trim().toUpperCase();

    return [
      'EDIT_EMI',
      'EDIT_PAID_EMI',
      'REPAYMENT_EDIT'
    ].includes(type);
  }

  getRequestTypeLabel(request: ApprovalRequest): string {
    const type = (request.requestType || '').trim().toUpperCase();

    switch (type) {
      case 'PAY_EMI':
      case 'REPAYMENT_PAY':
        return 'Pay EMI';

      case 'EDIT_EMI':
      case 'EDIT_PAID_EMI':
      case 'REPAYMENT_EDIT':
        return 'Edit Payment';

      case 'CREATE':
      case 'CREATE_LOAN':
        return 'Create Loan';

      case 'UPDATE':
      case 'UPDATE_LOAN':
        return 'Update Loan';

      case 'DELETE':
      case 'DELETE_LOAN':
        return 'Delete Loan';

      default:
        return type || '-';
    }
  }

  // =========================================================
  // LOAD LOAN / REPAYMENT REQUESTS
  // =========================================================

  loadRequests(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<ApprovalRequest[]>(
      `${this.apiUrl}/pending`
    ).subscribe({
      next: data => {
        this.requests = (data || []).map(request => {
          let requestDetails: any = {};

          try {
            const parsedData = JSON.parse(
              request.requestData || '{}'
            );

            requestDetails =
              parsedData && typeof parsedData === 'object'
                ? parsedData
                : {};
          } catch (error) {
            console.error(
              `Unable to parse request #${request.id}`,
              error
            );
          }

          return {
            ...request,
            loanDetails: requestDetails,
            repaymentDetails: request.repaymentDetails,
            linkedLoanDetails: request.linkedLoanDetails
          };
        });

        if (this.selectedRequest) {
          const updatedRequest = this.requests.find(
            request => request.id === this.selectedRequest!.id
          );

          if (updatedRequest) {
            this.selectedRequest = updatedRequest;
          } else {
            this.closeDetailsPopup();
          }
        }

        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage =
          error.status === 403
            ? 'Access denied. Only ADMIN can review requests.'
            : error.error?.message ||
              'Unable to load approval requests. Please try again.';

        console.error('Approval requests error:', error);
      }
    });
  }

  // =========================================================
  // LOAD FUND RECEIPT / PAYMENT REQUESTS
  // =========================================================

  loadFundRequests(): void {
    this.loadingFundRequests = true;
    this.fundErrorMessage = '';

    this.http.get<FundApprovalRequest[]>(
      `${this.fundApprovalApiUrl}/pending`
    ).subscribe({
      next: data => {
        this.fundRequests = (data || []).map(item => {
          let details: any = {};

          if (typeof item.requestData === 'string') {
            try {
              details = JSON.parse(item.requestData || '{}');
            } catch (error) {
              console.error(
                `Unable to parse fund request #${item.id}`,
                error
              );
            }
          } else if (
            item.requestData &&
            typeof item.requestData === 'object'
          ) {
            details = item.requestData;
          }

          // Preserve API fields and expose requestData fields
          // for straightforward display in the HTML template.
          return {
            ...details,
            ...item,
            requestData: item.requestData,
            amount:
              item.amount ??
              details.amount ??
              details.transactionAmount ??
              details.paidAmount,
            transactionType:
              item.transactionType ??
              details.transactionType ??
              details.type,
            category:
              item.category ??
              details.category,
            transactionDate:
              item.transactionDate ??
              details.transactionDate ??
              details.date,
            remark:
              item.remark ??
              details.remark ??
              details.remarks,
            voAlfName:
              item.voAlfName ??
              details.voAlfName,
            villageName:
              item.villageName ??
              details.villageName
          };
        });

        this.loadingFundRequests = false;

        if (this.selectedFundRequest) {
          const updated = this.fundRequests.find(
            item => item.id === this.selectedFundRequest!.id
          );

          if (updated) {
            this.selectedFundRequest = updated;
          } else {
            this.closeFundDetailsPopup();
          }
        }

        console.log(
          'Pending fund approval requests:',
          this.fundRequests
        );
      },
      error: error => {
        this.loadingFundRequests = false;

        this.fundErrorMessage =
          error.status === 403
            ? 'Access denied. You are not allowed to review fund requests.'
            : error.error?.message ||
              'Unable to load Fund Receipt/Payment approvals.';

        console.error('Fund approval requests error:', error);
      }
    });
  }

  // =========================================================
  // FUND REQUEST DISPLAY HELPERS
  // =========================================================

  getFundRequestType(request: FundApprovalRequest): string {
    const value = (
      request.requestType ||
      request.transactionType ||
      request.category ||
      ''
    ).toString().trim().toUpperCase();

    if (
      value.includes('RECEIPT') ||
      value.includes('RECEIVED') ||
      value.includes('INCOME') ||
      value.includes('FUND_RECEIVED') ||
      value.includes('BANK_FUND_RECEIVED')
    ) {
      return 'Receipt';
    }

    if (
      value.includes('PAYMENT') ||
      value.includes('TRANSFER') ||
      value.includes('EXPENSE') ||
      value.includes('DISTRIBUT') ||
      value.includes('FUND_PAID')
    ) {
      return 'Payment';
    }

    return value || 'Fund Transaction';
  }

  getFundRequestValue(
    request: FundApprovalRequest | null,
    field: string
  ): any {
    if (!request) {
      return '-';
    }

    const value = request[field];

    return value === null ||
      value === undefined ||
      value === ''
        ? '-'
        : value;
  }

  openFundDetailsPopup(request: FundApprovalRequest): void {
    this.selectedFundRequest = request;
    this.showFundDetailsPopup = true;
  }

  closeFundDetailsPopup(): void {
    this.showFundDetailsPopup = false;
    this.selectedFundRequest = null;
  }

  // =========================================================
  // APPROVE FUND REQUEST
  // =========================================================

  approveFundRequest(request: FundApprovalRequest): void {
    if (this.processingFundRequestId !== null) {
      return;
    }

    if (
      !confirm(
        `Approve ${this.getFundRequestType(request)} request #${request.id}?`
      )
    ) {
      return;
    }

    this.reviewFundRequest(request, 'approve');
  }

  // =========================================================
  // REJECT FUND REQUEST
  // =========================================================

  rejectFundRequest(request: FundApprovalRequest): void {
    if (this.processingFundRequestId !== null) {
      return;
    }

    if (
      !confirm(
        `Reject ${this.getFundRequestType(request)} request #${request.id}?`
      )
    ) {
      return;
    }

    this.reviewFundRequest(request, 'reject');
  }

  private reviewFundRequest(
    request: FundApprovalRequest,
    action: 'approve' | 'reject'
  ): void {
    this.processingFundRequestId = request.id;
    this.fundErrorMessage = '';
    this.fundSuccessMessage = '';

    this.http.post<any>(
      `${this.fundApprovalApiUrl}/${request.id}/${action}`,
      {
        remarks: action === 'approve'
          ? 'Approved by Admin'
          : 'Rejected by Admin'
      }
    ).subscribe({
      next: () => {
        this.processingFundRequestId = null;

        this.fundSuccessMessage =
          `${this.getFundRequestType(request)} request #${request.id} ` +
          `${action === 'approve' ? 'approved' : 'rejected'} successfully.`;

        this.closeFundDetailsPopup();
        this.loadFundRequests();
      },
      error: error => {
        this.processingFundRequestId = null;

        this.fundErrorMessage =
          error.error?.message ||
          `Unable to ${action} fund request #${request.id}.`;

        console.error(
          `Fund request ${action} error:`,
          error
        );
      }
    });
  }

  // =========================================================
  // USER REGISTRATION APPROVALS
  // =========================================================

  loadPendingUsers(): void {
    this.loadingUsers = true;
    this.userErrorMessage = '';

    this.http.get<UserRegistrationRequest[]>(
      `${this.userApprovalApiUrl}/pending`
    ).subscribe({
      next: data => {
        this.pendingUsers = data || [];
        this.loadingUsers = false;
      },
      error: error => {
        this.loadingUsers = false;

        this.userErrorMessage =
          error.status === 403
            ? 'Access denied. Only ADMIN can approve registrations.'
            : error.error?.message ||
              'Unable to load pending user registrations.';

        console.error(
          'Pending user registrations error:',
          error
        );
      }
    });
  }

  approveUser(user: UserRegistrationRequest): void {
    if (this.processingUserId !== null) {
      return;
    }

    if (!confirm(`Approve registration for ${user.name}?`)) {
      return;
    }

    this.reviewUserRegistration(user, 'approve');
  }

  rejectUser(user: UserRegistrationRequest): void {
    if (this.processingUserId !== null) {
      return;
    }

    if (!confirm(`Reject registration for ${user.name}?`)) {
      return;
    }

    this.reviewUserRegistration(user, 'reject');
  }

  private reviewUserRegistration(
    user: UserRegistrationRequest,
    action: 'approve' | 'reject'
  ): void {
    this.processingUserId = user.id;
    this.userErrorMessage = '';
    this.userSuccessMessage = '';

    this.http.post<UserRegistrationRequest>(
      `${this.userApprovalApiUrl}/${user.id}/${action}`,
      {}
    ).subscribe({
      next: () => {
        this.processingUserId = null;

        this.userSuccessMessage =
          `${user.name}'s registration has been ` +
          `${action === 'approve' ? 'approved' : 'rejected'} successfully.`;

        this.loadPendingUsers();
      },
      error: error => {
        this.processingUserId = null;

        this.userErrorMessage =
          error.error?.message ||
          `Unable to ${action} this registration. Please try again.`;

        console.error(
          'User registration review error:',
          error
        );
      }
    });
  }

  // =========================================================
  // LOAN / REPAYMENT DETAILS POPUP
  // =========================================================

  openDetailsPopup(request: ApprovalRequest): void {
    this.selectedRequest = request;
    this.showDetailsPopup = true;
  }

  closeDetailsPopup(): void {
    this.showDetailsPopup = false;
    this.selectedRequest = null;
  }

  // =========================================================
  // LOAN / REPAYMENT DATA HELPERS
  // =========================================================

  getRequestValue(
    request: ApprovalRequest | null,
    field: string
  ): any {
    if (!request) {
      return '-';
    }

    const value = (request.loanDetails || {})[field];

    return value === null ||
      value === undefined ||
      value === ''
        ? '-'
        : value;
  }

  getLoanValue(
    request: ApprovalRequest | null,
    field: string
  ): any {
    return this.getRequestValue(request, field);
  }

  getRepaymentId(request: ApprovalRequest | null): any {
    if (!request) {
      return '-';
    }

    return request.repaymentDetails?.repaymentId ??
      this.getRequestValue(request, 'repaymentId');
  }

  getRequestedPaidAmount(
    request: ApprovalRequest | null
  ): string {
    if (!request) {
      return this.formatAmount(null);
    }

    const value =
      request.repaymentDetails?.requestedPaidAmount ??
      this.getRequestValue(request, 'paidAmount');

    return this.formatAmount(value);
  }

  getRequestedPenaltyAmount(
    request: ApprovalRequest | null
  ): string {
    if (!request) {
      return this.formatAmount(null);
    }

    const value =
      request.repaymentDetails?.requestedPenaltyAmount ??
      this.getRequestValue(request, 'penaltyAmount');

    return this.formatAmount(value);
  }

  getRegularRepayment(
    request: ApprovalRequest | null
  ): string {
    if (!request) {
      return '-';
    }

    const value =
      request.repaymentDetails?.requestedRegularRepayment ??
      this.getRequestValue(request, 'regularRepayment');

    if (value === '-') {
      return '-';
    }

    return value === true || value === 'true' ? 'Yes' : 'No';
  }

  // =========================================================
  // COMMON FORMATTING
  // =========================================================

  formatAmount(value: any): string {
    if (
      value === null ||
      value === undefined ||
      value === '' ||
      !Number.isFinite(Number(value))
    ) {
      return '-';
    }

    return Number(value).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  formatDate(
    value: string | null | undefined
  ): string {
    if (!value) {
      return '-';
    }

    const date = new Date(value);

    if (isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  // =========================================================
  // LOAN / REPAYMENT APPROVE AND REJECT
  // =========================================================

  approveRequest(request: ApprovalRequest): void {
    if (this.processingRequestId !== null) {
      return;
    }

    if (
      !confirm(
        `Approve ${this.getRequestTypeLabel(request)} request #${request.id}?`
      )
    ) {
      return;
    }

    this.reviewRequest(request, 'approve');
  }

  rejectRequest(request: ApprovalRequest): void {
    if (this.processingRequestId !== null) {
      return;
    }

    if (
      !confirm(
        `Reject ${this.getRequestTypeLabel(request)} request #${request.id}?`
      )
    ) {
      return;
    }

    this.reviewRequest(request, 'reject');
  }

  private reviewRequest(
    request: ApprovalRequest,
    action: 'approve' | 'reject'
  ): void {
    this.processingRequestId = request.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.post<ApprovalRequest>(
      `${this.apiUrl}/${request.id}/${action}`,
      {
        remarks: action === 'approve'
          ? 'Approved by Admin'
          : 'Rejected by Admin'
      }
    ).subscribe({
      next: () => {
        this.processingRequestId = null;

        this.successMessage =
          `${this.getRequestTypeLabel(request)} request #${request.id} ` +
          `${action === 'approve' ? 'approved' : 'rejected'} successfully.`;

        this.closeDetailsPopup();
        this.loadRequests();
      },
      error: error => {
        this.processingRequestId = null;

        this.errorMessage =
          error.error?.message ||
          `Unable to ${action} this request. Please try again.`;

        console.error(`Request ${action} error:`, error);
      }
    });
  }
}
