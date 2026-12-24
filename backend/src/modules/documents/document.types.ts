export enum DocumentType {
  LR = 'lr',              // Lorry Receipt – the main transport document
  Invoice = 'invoice',
  POD = 'pod',            // Proof of Delivery – signed copy when goods arrive
  EwayBill = 'eway_bill',
  KYC = 'kyc',            // driver licence, RC, PAN…
  Other = 'other',
}

/**
 *  uploaded ──► processing ──► extracted     (AI is confident)
 *                    │      └─► needs_review  (AI unsure / not built yet) ──► verified | rejected (human)
 *                    └────────► failed        (error after 3 retries)
 */
export enum DocumentStatus {
  Uploaded = 'uploaded',
  Processing = 'processing',
  Extracted = 'extracted',
  NeedsReview = 'needs_review',
  Verified = 'verified',
  Rejected = 'rejected',
  Failed = 'failed',
}

export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
