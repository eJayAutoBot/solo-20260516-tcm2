export interface PaymentRecord {
  supplierName: string;
  orderNo: string;
  amount: number;
  date?: string;
  [key: string]: any;
}

export interface ReconciliationMatch {
  type: 'exact' | 'amount_diff' | 'duplicate' | 'internal_only' | 'supplier_only';
  internalRecord?: PaymentRecord;
  supplierRecord?: PaymentRecord;
  amountDiff?: number;
  notes?: string;
}

export interface ReconciliationResult {
  exactMatches: ReconciliationMatch[];
  amountDiffs: ReconciliationMatch[];
  duplicates: ReconciliationMatch[];
  internalOnly: ReconciliationMatch[];
  supplierOnly: ReconciliationMatch[];
}

export interface SummaryReport {
  totalInternalRecords: number;
  totalSupplierRecords: number;
  exactMatchCount: number;
  amountDiffCount: number;
  duplicateCount: number;
  internalOnlyCount: number;
  supplierOnlyCount: number;
  totalAmountMatched: number;
  totalAmountDiff: number;
  date: string;
}
