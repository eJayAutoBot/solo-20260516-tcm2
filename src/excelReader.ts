import * as XLSX from 'xlsx';
import { PaymentRecord } from './types';

export interface ColumnMapping {
  supplierName: string;
  orderNo: string;
  amount: string;
  date?: string;
}

const DEFAULT_MAPPING: ColumnMapping = {
  supplierName: '供应商名称',
  orderNo: '订单号',
  amount: '金额',
  date: '日期'
};

export function readExcel(filePath: string, mapping?: ColumnMapping): PaymentRecord[] {
  const actualMapping = { ...DEFAULT_MAPPING, ...mapping };
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = XLSX.utils.sheet_to_json(worksheet);

  return rawData.map((row: any, index: number) => {
    const supplierName = String(row[actualMapping.supplierName] || '').trim();
    const orderNo = String(row[actualMapping.orderNo] || '').trim();
    const amount = parseAmount(row[actualMapping.amount]);
    const date = actualMapping.date ? String(row[actualMapping.date] || '') : undefined;

    return {
      supplierName,
      orderNo,
      amount,
      date,
      ...row
    };
  }).filter(record => record.supplierName && record.orderNo);
}

function parseAmount(value: any): number {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    return parseFloat(cleaned) || 0;
  }
  return 0;
}
