import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { formatCurrency, fromPaise, safePercent } from './money.js';
import { formatIndianDate } from './dates.js';

/**
 * Mitigate CSV formula injection (Excel/Sheets evaluating =, +, -, @, \t, \r).
 */
function csvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvReport(transactions, currencyCode = 'INR') {
  const headers = [
    'Date',
    'Title',
    'Type',
    'Category',
    'Payment Method',
    'Merchant/Source',
    'Classification',
    `Amount (${currencyCode})`,
    'Tags',
    'Notes',
  ];

  const rows = transactions.map((t) => [
    formatIndianDate(t.transactionDate),
    t.title,
    t.type,
    t.categoryId?.name || 'Uncategorized',
    t.paymentMethod || '',
    t.merchant || t.source || '',
    t.spendingClassification || '',
    fromPaise(t.amount).toFixed(2),
    (t.tags || []).join('; '),
    t.description || '',
  ]);

  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((r) => r.map(csvCell).join(',')),
  ];
  return '\uFEFF' + lines.join('\r\n');
}

export async function generateExcelReport({
  transactions,
  summary,
  user,
  startDate,
  endDate,
  currencyCode = 'INR',
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'PennyWise';
  wb.created = new Date();

  const summarySheet = wb.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 28 },
    { header: 'Value', key: 'value', width: 24 },
  ];
  summarySheet.addRows([
    { metric: 'Account Holder', value: user?.name || 'User' },
    { metric: 'Report Period', value: `${formatIndianDate(startDate)} - ${formatIndianDate(endDate)}` },
    { metric: 'Total Income', value: formatCurrency(summary.totalIncomePaise, currencyCode) },
    { metric: 'Total Expenses', value: formatCurrency(summary.totalExpensePaise, currencyCode) },
    { metric: 'Remaining Balance / Savings', value: formatCurrency(summary.balancePaise, currencyCode) },
    { metric: 'Savings Rate', value: `${safePercent(summary.balancePaise, summary.totalIncomePaise)}%` },
    { metric: 'Total Transactions', value: transactions.length },
  ]);
  summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  summarySheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF14213D' },
  };

  const txSheet = wb.addWorksheet('Transactions');
  txSheet.columns = [
    { header: 'Date', key: 'date', width: 15 },
    { header: 'Title', key: 'title', width: 28 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Payment Method', key: 'paymentMethod', width: 16 },
    { header: 'Merchant/Source', key: 'merchant', width: 20 },
    { header: 'Classification', key: 'classification', width: 18 },
    { header: `Amount (${currencyCode})`, key: 'amount', width: 16 },
    { header: 'Notes', key: 'notes', width: 32 },
  ];

  txSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  txSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF14213D' },
  };

  transactions.forEach((t) => {
    txSheet.addRow({
      date: formatIndianDate(t.transactionDate),
      title: t.title,
      type: t.type,
      category: t.categoryId?.name || 'Uncategorized',
      paymentMethod: t.paymentMethod || '',
      merchant: t.merchant || t.source || '',
      classification: t.spendingClassification || '',
      amount: fromPaise(t.amount),
      notes: t.description || '',
    });
  });

  txSheet.getColumn('amount').numFmt = '#,##0.00';

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export function generatePdfReport({
  transactions,
  summary,
  categoryBreakdown = [],
  user,
  startDate,
  endDate,
  currencyCode = 'INR',
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 84).fill('#14213D');
    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('PennyWise Financial Report', 40, 24);
    doc
      .fillColor('#DDF7EB')
      .fontSize(10)
      .font('Helvetica')
      .text(
        `${user?.name || 'User'}  |  ${formatIndianDate(startDate)} - ${formatIndianDate(endDate)}`,
        40,
        54
      );

    doc.moveDown(3);
    doc.y = 104;

    // Summary metrics box
    const boxY = doc.y;
    const cardW = (doc.page.width - 80 - 24) / 3;
    const cards = [
      { label: 'TOTAL INCOME', value: formatCurrency(summary.totalIncomePaise, currencyCode), color: '#10B981' },
      { label: 'TOTAL EXPENSES', value: formatCurrency(summary.totalExpensePaise, currencyCode), color: '#EF4444' },
      { label: 'NET SAVINGS', value: formatCurrency(summary.balancePaise, currencyCode), color: '#14213D' },
    ];

    cards.forEach((card, i) => {
      const x = 40 + i * (cardW + 12);
      doc.roundedRect(x, boxY, cardW, 60, 8).fillAndStroke('#F7F9FC', '#E5E7EB');
      doc.fillColor('#8792A2').fontSize(8).font('Helvetica-Bold').text(card.label, x + 12, boxY + 12);
      doc.fillColor(card.color).fontSize(14).font('Helvetica-Bold').text(card.value, x + 12, boxY + 28, {
        width: cardW - 24,
      });
    });

    doc.y = boxY + 80;
    doc
      .fillColor('#202938')
      .fontSize(10)
      .font('Helvetica')
      .text(
        `Savings Rate: ${safePercent(summary.balancePaise, summary.totalIncomePaise)}%   |   Transactions: ${transactions.length}`,
        40,
        doc.y
      );

    if (categoryBreakdown.length > 0) {
      doc.moveDown(1.5);
      doc.fillColor('#14213D').fontSize(13).font('Helvetica-Bold').text('Top Expense Categories', 40);
      doc.moveDown(0.5);
      categoryBreakdown.slice(0, 8).forEach((cat) => {
        const lineY = doc.y;
        doc.fillColor('#202938').fontSize(10).font('Helvetica').text(cat.name, 40, lineY, { width: 220 });
        doc.text(formatCurrency(cat.totalPaise, currencyCode), 280, lineY, { width: 120, align: 'right' });
        doc.fillColor('#8792A2').text(`${cat.percentage}%`, 420, lineY, { width: 100, align: 'right' });
        doc.moveDown(0.4);
      });
    }

    doc.moveDown(1.2);
    doc.fillColor('#14213D').fontSize(13).font('Helvetica-Bold').text('Transactions', 40);
    doc.moveDown(0.5);

    const drawTableHeader = () => {
      const y = doc.y;
      doc.rect(40, y, doc.page.width - 80, 22).fill('#14213D');
      doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
      doc.text('Date', 48, y + 6, { width: 75 });
      doc.text('Title', 125, y + 6, { width: 165 });
      doc.text('Category', 295, y + 6, { width: 95 });
      doc.text('Type', 395, y + 6, { width: 55 });
      doc.text('Amount', 450, y + 6, { width: 95, align: 'right' });
      doc.y = y + 26;
    };

    drawTableHeader();

    transactions.slice(0, 150).forEach((t, idx) => {
      if (doc.y > doc.page.height - 60) {
        doc.addPage();
        drawTableHeader();
      }
      const y = doc.y;
      if (idx % 2 === 1) {
        doc.rect(40, y - 2, doc.page.width - 80, 18).fill('#F7F9FC');
      }
      doc.fillColor('#202938').fontSize(8.5).font('Helvetica');
      doc.text(formatIndianDate(t.transactionDate), 48, y + 2, { width: 75 });
      doc.text(String(t.title || '').slice(0, 32), 125, y + 2, { width: 165 });
      doc.text(String(t.categoryId?.name || 'Other').slice(0, 16), 295, y + 2, { width: 95 });
      doc.fillColor(t.type === 'income' ? '#10B981' : '#EF4444').text(t.type, 395, y + 2, { width: 55 });
      doc.text(
        `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currencyCode)}`,
        450,
        y + 2,
        { width: 95, align: 'right' }
      );
      doc.y = y + 18;
    });

    if (transactions.length > 150) {
      doc.moveDown(0.5);
      doc
        .fillColor('#8792A2')
        .fontSize(8.5)
        .text(`Showing first 150 of ${transactions.length} transactions. Export CSV/Excel for full history.`, 40);
    }

    doc.end();
  });
}
