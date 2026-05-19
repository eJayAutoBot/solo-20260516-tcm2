import { PaymentRecord, ReconciliationResult, ReconciliationMatch } from './types';

export function reconcile(
  internalRecords: PaymentRecord[],
  supplierRecords: PaymentRecord[]
): ReconciliationResult {
  const result: ReconciliationResult = {
    exactMatches: [],
    amountDiffs: [],
    duplicates: [],
    internalOnly: [],
    supplierOnly: []
  };

  const internalMap = new Map<string, PaymentRecord[]>();
  const supplierMap = new Map<string, PaymentRecord[]>();

  internalRecords.forEach(record => {
    const key = getKey(record);
    if (!internalMap.has(key)) {
      internalMap.set(key, []);
    }
    internalMap.get(key)!.push(record);
  });

  supplierRecords.forEach(record => {
    const key = getKey(record);
    if (!supplierMap.has(key)) {
      supplierMap.set(key, []);
    }
    supplierMap.get(key)!.push(record);
  });

  const processedInternal = new Set<PaymentRecord>();
  const processedSupplier = new Set<PaymentRecord>();

  internalMap.forEach((records, key) => {
    if (supplierMap.has(key)) {
      const supplierRecs = supplierMap.get(key)!;
      processMatchingKey(records, supplierRecs, result, processedInternal, processedSupplier);
    }
  });

  internalRecords.forEach(record => {
    if (!processedInternal.has(record)) {
      result.internalOnly.push({
        type: 'internal_only',
        internalRecord: record
      });
    }
  });

  supplierRecords.forEach(record => {
    if (!processedSupplier.has(record)) {
      result.supplierOnly.push({
        type: 'supplier_only',
        supplierRecord: record
      });
    }
  });

  return result;
}

function getKey(record: PaymentRecord): string {
  return `${record.supplierName}|${record.orderNo}`;
}

function processMatchingKey(
  internalRecs: PaymentRecord[],
  supplierRecs: PaymentRecord[],
  result: ReconciliationResult,
  processedInternal: Set<PaymentRecord>,
  processedSupplier: Set<PaymentRecord>
) {
  const internalSorted = [...internalRecs].sort((a, b) => a.amount - b.amount);
  const supplierSorted = [...supplierRecs].sort((a, b) => a.amount - b.amount);

  let i = 0, j = 0;
  while (i < internalSorted.length && j < supplierSorted.length) {
    const intRec = internalSorted[i];
    const supRec = supplierSorted[j];

    if (Math.abs(intRec.amount - supRec.amount) < 0.01) {
      result.exactMatches.push({
        type: 'exact',
        internalRecord: intRec,
        supplierRecord: supRec
      });
      processedInternal.add(intRec);
      processedSupplier.add(supRec);
      i++;
      j++;
    } else {
      const diff = intRec.amount - supRec.amount;
      if (Math.abs(diff) < 1000) {
        result.amountDiffs.push({
          type: 'amount_diff',
          internalRecord: intRec,
          supplierRecord: supRec,
          amountDiff: diff,
          notes: `金额差异: ${diff.toFixed(2)}`
        });
        processedInternal.add(intRec);
        processedSupplier.add(supRec);
        i++;
        j++;
      } else if (intRec.amount < supRec.amount) {
        i++;
      } else {
        j++;
      }
    }
  }

  internalRecs.forEach(rec => {
    if (!processedInternal.has(rec)) {
      const similar = supplierRecs.filter(sup => 
        !processedSupplier.has(sup) && 
        Math.abs(rec.amount - sup.amount) < 0.01
      );
      if (similar.length > 0) {
        result.duplicates.push({
          type: 'duplicate',
          internalRecord: rec,
          supplierRecord: similar[0],
          notes: '疑似重复记录'
        });
        processedInternal.add(rec);
        processedSupplier.add(similar[0]);
      }
    }
  });
}
