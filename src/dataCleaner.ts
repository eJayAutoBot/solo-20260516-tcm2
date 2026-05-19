import { PaymentRecord } from './types';

export function cleanAndNormalize(records: PaymentRecord[]): PaymentRecord[] {
  return records.map(record => ({
    ...record,
    supplierName: normalizeSupplierName(record.supplierName),
    orderNo: normalizeOrderNo(record.orderNo),
    amount: Math.round(record.amount * 100) / 100
  }));
}

function normalizeSupplierName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/有限公司|有限责任公司|股份有限公司/g, '')
    .replace(/[（）()]/g, '')
    .trim();
}

function normalizeOrderNo(orderNo: string): string {
  return orderNo
    .trim()
    .toUpperCase()
    .replace(/[-\s_]/g, '');
}
