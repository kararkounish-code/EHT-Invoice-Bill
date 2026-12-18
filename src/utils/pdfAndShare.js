import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { formatPlain2 } from './calculations';

export function buildPdfFilename(invoice) {
  const rawInv = (invoice.invoiceNo || 'EHT-Invoice').replace(/[^a-zA-Z0-9_-]+/g, '-');
  const rawCompany = (invoice.billedTo?.name || 'Company')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return `${rawInv}_${rawCompany}.pdf`;
}

export async function generateInvoicePdf(element, invoice) {
  if (!element) {
    throw new Error('Invoice preview element is not ready.');
  }

  // Wait for images inside the invoice element (e.g. /eht-logo.png) to finish loading
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    })
  );

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 4;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
  const renderW = canvas.width * ratio;
  const renderH = canvas.height * ratio;
  const offsetX = (pageWidth - renderW) / 2;
  const offsetY = margin;

  pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');

  const filename = buildPdfFilename(invoice);
  const blob = pdf.output('blob');
  return { pdf, blob, filename };
}

export async function downloadInvoicePdf(element, invoice) {
  const { pdf, filename } = await generateInvoicePdf(element, invoice);
  pdf.save(filename);
  return filename;
}

export async function shareInvoiceBill(element, invoice, totals) {
  const { pdf, blob, filename } = await generateInvoicePdf(element, invoice);

  const summaryLines = [
    `*Efficient Heat Treater — Tax Invoice*`,
    `Invoice No: ${invoice.invoiceNo || '-'}`,
    `Date: ${invoice.invoiceDate || '-'}`,
    `Billed To: ${invoice.billedTo?.name || '-'}`,
    `Total Invoice Value: Rs. ${formatPlain2(totals.totalValue)}`,
    `Amount in Words: ${totals.amountInWords}`,
  ];
  const summaryText = summaryLines.join('\n');

  const file = new File([blob], filename, { type: 'application/pdf' });

  // Mobile native share (supports sharing PDF directly to WhatsApp)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `Tax Invoice ${invoice.invoiceNo || ''}`,
        text: summaryText,
        files: [file],
      });
      return { mode: 'native-share', filename };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { mode: 'cancelled', filename };
      }
      // Fall through to desktop fallback if native share fails
    }
  }

  // Desktop fallback: download PDF + open WhatsApp Web with pre-filled summary
  pdf.save(filename);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return { mode: 'whatsapp-fallback', filename };
}
