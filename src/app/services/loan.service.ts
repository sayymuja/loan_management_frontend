
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable } from 'rxjs';

// =========================================================
// LOAN INTERFACE
// =========================================================

export interface Loan {
  id?: number;

  cmrcId?: number;
  cmrcName?: string;

  voAlfId?: number;
  voAlfName?: string;

  groupId?: number;
  groupName?: string;
  villageName?: string;

  womanId?: number;
  womanName?: string;

  sanctionedAmount?: number;
  processingFee?: number;
  totalAmount?: number;
  loanAmount?: number;

  loanPurpose?: string;
  loanGivenDate?: string;

  repaymentPeriodMonths?: number;
  interestRate?: number;
  interestType?: string;
  monthlyEmi?: number;

  loanStatus?: string;

  // Cash / Bank disbursement
  paymentMode?: 'CASH' | 'BANK';

  totalInterestReceived?: number;
}

// =========================================================
// LOAN APPROVAL REQUEST INTERFACE
// =========================================================

export interface LoanApprovalRequest {
  id: number;
  requestType: 'CREATE' | 'UPDATE' | 'DELETE' | string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;

  loanId: number | null;
  requestData?: string;

  requestedByUserId?: number;
  requestedByName?: string;

  cmrcId?: number;
  createdAt?: string;
  reviewedAt?: string;
  adminRemarks?: string;
}

// =========================================================
// LOAN IMAGE INTERFACE
// =========================================================

export interface LoanImage {
  id?: number;
  loanId?: number;
  fileName?: string;
  contentType?: string;
  fileSize?: number;
  viewUrl?: string;
  downloadUrl?: string;
  uploadedAt?: string;
}

// =========================================================
// SERVICE
// =========================================================

@Injectable({
  providedIn: 'root'
})
export class LoanService {

  private apiUrl = '${environment.apiUrl}/loan';

  private imageApiUrl = '${environment.apiUrl}/loan-images';

  constructor(private http: HttpClient) {}

  // =========================================================
  // GET ALL
  // =========================================================

  getAll(): Observable<Loan[]> {
    return this.http.get<Loan[]>(this.apiUrl);
  }

  // =========================================================
  // GET BY ID
  // =========================================================

  getById(id: number): Observable<Loan> {
    return this.http.get<Loan>(`${this.apiUrl}/${id}`);
  }

  // =========================================================
  // GET LOANS BY WOMAN
  // =========================================================

  getByWomanId(womanId: number): Observable<Loan[]> {
    return this.http.get<Loan[]>(
      `${this.apiUrl}/woman/${womanId}`
    );
  }

  // =========================================================
  // CREATE
  // USER: Approval Request
  // ADMIN: Direct Loan Creation
  // =========================================================

  create(loan: Loan): Observable<Loan | LoanApprovalRequest> {
    const payload: Loan = {
      ...loan,
      paymentMode: this.normalizePaymentMode(loan.paymentMode)
    };

    return this.http.post<Loan | LoanApprovalRequest>(
      this.apiUrl,
      payload
    );
  }

  // =========================================================
  // UPDATE
  // USER: Approval Request
  // ADMIN: Direct Update
  // =========================================================

  update(
    id: number,
    loan: Loan
  ): Observable<Loan | LoanApprovalRequest> {

    const payload: Loan = {
      ...loan,
      paymentMode: this.normalizePaymentMode(loan.paymentMode)
    };

    return this.http.put<Loan | LoanApprovalRequest>(
      `${this.apiUrl}/${id}`,
      payload
    );
  }

  // =========================================================
  // NORMALIZE PAYMENT MODE
  // =========================================================

  private normalizePaymentMode(
    paymentMode?: string
  ): 'CASH' | 'BANK' {

    const mode = String(paymentMode || 'CASH')
      .trim()
      .toUpperCase();

    if (mode !== 'CASH' && mode !== 'BANK') {
      throw new Error(
        'Payment mode must be CASH or BANK.'
      );
    }

    return mode;
  }

  // =========================================================
  // DELETE
  // USER: Approval Request
  // ADMIN: Direct Delete
  // =========================================================

  delete(
    id: number
  ): Observable<string | LoanApprovalRequest> {

    return this.http.delete<string | LoanApprovalRequest>(
      `${this.apiUrl}/${id}`,
      { responseType: 'json' }
    );
  }

  // =========================================================
  // GENERATE CL SCHEDULE
  // =========================================================

  generateClSchedule(loanId: number): Observable<any[]> {
    return this.http.post<any[]>(
      `${environment.apiUrl}/cl-schedule/generate/${loanId}`,
      {}
    );
  }

  // =========================================================
  // GENERATE REPAYMENT
  // =========================================================

  generateRepayment(loanId: number): Observable<any[]> {
    return this.http.post<any[]>(
      `${environment.apiUrl}/repayment/generate/${loanId}`,
      {}
    );
  }

  // =========================================================
  // GET LOANS BY VO / ALF
  // =========================================================

  getByVoAlfId(voAlfId: number): Observable<Loan[]> {
    return this.http.get<Loan[]>(
      `${this.apiUrl}/vo-alf/${voAlfId}`
    );
  }

  // =========================================================
  // GET LOANS BY GROUP
  // =========================================================

  getByGroupId(groupId: number): Observable<Loan[]> {
    return this.http.get<Loan[]>(
      `${this.apiUrl}/group/${groupId}`
    );
  }

  // =========================================================
  // LOAN IMAGE - UPLOAD
  // =========================================================

  uploadImages(
    loanId: number,
    files: File[]
  ): Observable<LoanImage[]> {

    const formData = new FormData();

    files.forEach((file: File) => {
      formData.append('files', file);
    });

    return this.http.post<LoanImage[]>(
      `${this.imageApiUrl}/upload/${loanId}`,
      formData
    );
  }

  // =========================================================
  // LOAN IMAGE - GET BY LOAN
  // =========================================================

  getImagesByLoan(loanId: number): Observable<LoanImage[]> {
    return this.http.get<LoanImage[]>(
      `${this.imageApiUrl}/loan/${loanId}`
    );
  }

  // =========================================================
  // LOAN IMAGE - VIEW URL
  // =========================================================

  getImageViewUrl(imageId: number): string {
    return `${this.imageApiUrl}/view/${imageId}`;
  }

  // =========================================================
  // LOAN IMAGE - DOWNLOAD URL
  // =========================================================

  getImageDownloadUrl(imageId: number): string {
    return `${this.imageApiUrl}/download/${imageId}`;
  }

  // =========================================================
  // LOAN IMAGE - DELETE
  // =========================================================

  deleteImage(imageId: number): Observable<any> {
    return this.http.delete<any>(
      `${this.imageApiUrl}/${imageId}`
    );
  }
}
