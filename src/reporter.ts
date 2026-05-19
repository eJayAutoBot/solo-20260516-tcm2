import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import { ReconciliationResult, SummaryReport, PaymentRecord, ReconciliationMatch } from './types';

export function generateSummaryReport(
  result: ReconciliationResult,
  internalCount: number,
  supplierCount: number
): SummaryReport {
  const totalAmountMatched = result.exactMatches.reduce((sum, match) => 
    sum + (match.internalRecord?.amount || 0), 0
  );

  const totalAmountDiff = result.amountDiffs.reduce((sum, match) => 
    sum + Math.abs(match.amountDiff || 0), 0
  );

  return {
    totalInternalRecords: internalCount,
    totalSupplierRecords: supplierCount,
    exactMatchCount: result.exactMatches.length,
    amountDiffCount: result.amountDiffs.length,
    duplicateCount: result.duplicates.length,
    internalOnlyCount: result.internalOnly.length,
    supplierOnlyCount: result.supplierOnly.length,
    totalAmountMatched,
    totalAmountDiff,
    date: new Date().toISOString().split('T')[0]
  };
}

export function saveReconciliationResult(
  result: ReconciliationResult,
  summary: SummaryReport,
  outputDir: string
) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const allRecords: any[] = [];

  result.exactMatches.forEach(match => {
    allRecords.push(formatMatchRow(match, '完全一致'));
  });

  result.amountDiffs.forEach(match => {
    allRecords.push(formatMatchRow(match, '金额差异'));
  });

  result.duplicates.forEach(match => {
    allRecords.push(formatMatchRow(match, '疑似重复'));
  });

  result.internalOnly.forEach(match => {
    allRecords.push(formatMatchRow(match, '仅内部台账'));
  });

  result.supplierOnly.forEach(match => {
    allRecords.push(formatMatchRow(match, '仅供应商清单'));
  });

  const ws = XLSX.utils.json_to_sheet(allRecords);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '对账结果');

  const summaryWs = XLSX.utils.json_to_sheet([
    { '项目': '内部台账记录数', '数值': summary.totalInternalRecords },
    { '项目': '供应商清单记录数', '数值': summary.totalSupplierRecords },
    { '项目': '完全一致', '数值': summary.exactMatchCount },
    { '项目': '金额差异', '数值': summary.amountDiffCount },
    { '项目': '疑似重复', '数值': summary.duplicateCount },
    { '项目': '仅内部台账', '数值': summary.internalOnlyCount },
    { '项目': '仅供应商清单', '数值': summary.supplierOnlyCount },
    { '项目': '匹配总金额', '数值': summary.totalAmountMatched },
    { '项目': '差异总金额', '数值': summary.totalAmountDiff }
  ]);
  XLSX.utils.book_append_sheet(wb, summaryWs, '汇总报告');

  const outputPath = path.join(outputDir, `对账结果_${summary.date}.xlsx`);
  XLSX.writeFile(wb, outputPath);

  console.log(`对账结果已保存到: ${outputPath}`);
  return outputPath;
}

function formatMatchRow(match: ReconciliationMatch, type: string): any {
  return {
    '对账类型': type,
    '供应商名称（内部）': match.internalRecord?.supplierName || '',
    '订单号（内部）': match.internalRecord?.orderNo || '',
    '金额（内部）': match.internalRecord?.amount || 0,
    '日期（内部）': match.internalRecord?.date || '',
    '供应商名称（供应商）': match.supplierRecord?.supplierName || '',
    '订单号（供应商）': match.supplierRecord?.orderNo || '',
    '金额（供应商）': match.supplierRecord?.amount || 0,
    '日期（供应商）': match.supplierRecord?.date || '',
    '金额差异': match.amountDiff || 0,
    '备注': match.notes || ''
  };
}
