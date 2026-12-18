export const HISTORY_STORAGE_KEY = 'eht_invoice_history_v1';
export const RETENTION_DAYS = 365;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Deletes any invoice older than 365 days and returns the cleaned array sorted newest-first.
 */
export function cleanupExpiredHistory(records, nowMs = Date.now()) {
  const maxAgeMs = RETENTION_DAYS * MS_PER_DAY;
  return (Array.isArray(records) ? records : [])
    .filter((entry) => {
      if (!entry || !entry.createdAt) return false;
      const createdMs = new Date(entry.createdAt).getTime();
      if (!Number.isFinite(createdMs)) return false;
      return nowMs - createdMs <= maxAgeMs;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getDaysRemaining(createdAt, nowMs = Date.now()) {
  const createdMs = new Date(createdAt).getTime();
  if (!Number.isFinite(createdMs)) return 0;
  const elapsedDays = Math.floor((nowMs - createdMs) / MS_PER_DAY);
  return Math.max(0, RETENTION_DAYS - elapsedDays);
}

export function loadAndCleanHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const cleaned = cleanupExpiredHistory(parsed);
    if (cleaned.length !== (Array.isArray(parsed) ? parsed.length : 0)) {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveInvoiceToHistory(invoice, totalValue) {
  const existing = loadAndCleanHistory();
  const nowIso = new Date().toISOString();
  const recordId = invoice.historyId || `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const record = {
    id: recordId,
    createdAt: nowIso,
    updatedAt: nowIso,
    invoiceNo: invoice.invoiceNo || 'EHT/NEW',
    invoiceDate: invoice.invoiceDate || '',
    companyName: invoice.billedTo?.name || 'Unknown Company',
    totalValue: Number(totalValue) || 0,
    invoice: JSON.parse(JSON.stringify({ ...invoice, historyId: recordId })),
  };

  // Replace existing entry with same historyId, or prepend new entry
  const idx = existing.findIndex((item) => item.id === recordId);
  let next;
  if (idx >= 0) {
    record.createdAt = existing[idx].createdAt || nowIso;
    next = [...existing];
    next[idx] = record;
  } else {
    next = [record, ...existing];
  }

  const cleaned = cleanupExpiredHistory(next);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (err) {
    console.error('Failed to save invoice history:', err);
  }
  return { history: cleaned, savedRecord: record };
}

export function deleteHistoryRecord(id) {
  const existing = loadAndCleanHistory();
  const next = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.error('Failed to delete history record:', err);
  }
  return next;
}
