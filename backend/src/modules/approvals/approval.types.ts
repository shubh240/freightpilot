/** Kinds of risky actions that need a human "yes" before they happen */
export enum ApprovalType {
  PaymentRelease = 'payment_release', // pay the transporter's balance
  DisputeReply = 'dispute_reply',     // send a reply to a customer complaint
  DocumentReview = 'document_review', // AI wasn't sure about a document → human checks it
}

export enum ApprovalStatus {
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected',
}
