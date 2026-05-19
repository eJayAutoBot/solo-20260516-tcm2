#!/usr/bin/env node

import { Command } from 'commander';
import { readExcel } from './excelReader';
import { cleanAndNormalize } from './dataCleaner';
import { reconcile } from './matcher';
import { generateSummaryReport, saveReconciliationResult } from './reporter';

const program = new Command();

program
  .name('reconciliation')
  .description('供应商回款差异对账 CLI 工具')
  .version('1.0.0')
  .requiredOption('-i, --internal <path>', '内部应收回款台账 Excel 文件路径')
  .requiredOption('-s, --supplier <path>', '供应商打款清单 Excel 文件路径')
  .option('-o, --output <dir>', '输出目录', './output')
  .parse(process.argv);

const options = program.opts();

async function main() {
  try {
    console.log('正在读取内部台账...');
    const internalRaw = readExcel(options.internal);
    console.log(`读取到 ${internalRaw.length} 条内部记录`);

    console.log('正在读取供应商清单...');
    const supplierRaw = readExcel(options.supplier);
    console.log(`读取到 ${supplierRaw.length} 条供应商记录`);

    console.log('正在清洗和标准化数据...');
    const internalRecords = cleanAndNormalize(internalRaw);
    const supplierRecords = cleanAndNormalize(supplierRaw);

    console.log('正在进行对账匹配...');
    const result = reconcile(internalRecords, supplierRecords);

    console.log('正在生成汇总报告...');
    const summary = generateSummaryReport(
      result,
      internalRecords.length,
      supplierRecords.length
    );

    console.log('\n===== 对账汇总 =====');
    console.log(`内部台账记录数: ${summary.totalInternalRecords}`);
    console.log(`供应商清单记录数: ${summary.totalSupplierRecords}`);
    console.log(`完全一致: ${summary.exactMatchCount}`);
    console.log(`金额差异: ${summary.amountDiffCount}`);
    console.log(`疑似重复: ${summary.duplicateCount}`);
    console.log(`仅内部台账: ${summary.internalOnlyCount}`);
    console.log(`仅供应商清单: ${summary.supplierOnlyCount}`);
    console.log(`匹配总金额: ${summary.totalAmountMatched.toFixed(2)}`);
    console.log(`差异总金额: ${summary.totalAmountDiff.toFixed(2)}`);
    console.log('====================\n');

    console.log('正在保存对账结果...');
    saveReconciliationResult(result, summary, options.output);

    console.log('对账完成！');
  } catch (error) {
    console.error('对账过程中发生错误:', error);
    process.exit(1);
  }
}

main();
