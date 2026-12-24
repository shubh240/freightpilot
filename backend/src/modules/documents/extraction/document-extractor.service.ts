import { Injectable } from '@nestjs/common';
import { DocumentType } from '../document.types';

export interface ExtractionInput {
  type: DocumentType;
  mimeType: string;
  file: Buffer;
  shipment: { shipmentNumber: string; origin: string; destination: string; weightKg: number };
}

export interface ExtractionResult {
  data: Record<string, unknown>; // the fields the AI read from the document
  confidence: number;            // 0.0 – 1.0
  notes?: string;                // e.g. "weight on LR (8,200 kg) differs from booking (8,000 kg)"
}

/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🧠 AI SLOT – Shubham writes this part by hand                   ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Everything around this is ready: upload, storage, queue, retries,
 * status updates, "needs review" approvals, audit log, UI.
 *
 * Your job (later):
 *   1. Send the file to a vision LLM (Gemini can read PDFs and images)
 *   2. Ask for JSON with the fields for this document type (LR: lrNumber,
 *      consignor, consignee, from, to, weightKg, freight, date…)
 *   3. Validate the answer with a zod schema (withStructuredOutput)
 *   4. Compare with the shipment (weight/route match?) and set confidence
 *   5. Return { data, confidence, notes }
 *
 * Rules the worker already applies to your result:
 *   - return null                → status "needs_review" + approval for a human
 *   - confidence >= 0.8          → status "extracted"
 *   - confidence <  0.8          → status "needs_review" + approval for a human
 *   - throw an error             → BullMQ retries (3 tries), then status "failed"
 */
@Injectable()
export class DocumentExtractorService {
  // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/no-unused-vars
  async extract(input: ExtractionInput): Promise<ExtractionResult | null> {
    // TODO(Shubham): AI extraction goes here.
    return null; // "not built yet" → every document goes to human review for now
  }
}
