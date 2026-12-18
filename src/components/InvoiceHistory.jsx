import React from 'react';
import { History, FileUp, Download, Trash2, Clock } from 'lucide-react';
import { formatPlain2 } from '../utils/calculations';
import { getDaysRemaining } from '../utils/history';

export default function InvoiceHistory({
  history,
  onLoadRecord,
  onDownloadRecord,
  onDeleteRecord,
  isExporting,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <History className="h-5 w-5 text-emerald-700" />
            Invoice History ({history.length})
          </h2>
          <p className="text-xs text-slate-500">
            1-year rolling storage in localStorage. Bills older than 365 days are automatically
            cleaned on startup.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Clock className="h-3.5 w-3.5" />
          365-Day Auto Retention
        </span>
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <History className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700">No saved invoices yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Click &quot;Save History&quot; or &quot;Download PDF&quot; on any invoice to store it here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Invoice No</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3 text-right">Total (Rs.)</th>
                  <th className="px-4 py-3 text-center">Auto-Clean</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((record) => {
                  const daysLeft = getDaysRemaining(record.createdAt);
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-emerald-900">
                        {record.invoiceNo}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{record.invoiceDate}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {record.companyName}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {formatPlain2(record.totalValue)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {daysLeft}d left
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadRecord(record)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            <FileUp className="h-3.5 w-3.5" />
                            Load &amp; Edit
                          </button>
                          <button
                            type="button"
                            disabled={isExporting}
                            onClick={() => onDownloadRecord(record)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(record.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {history.map((record) => {
              const daysLeft = getDaysRemaining(record.createdAt);
              return (
                <div key={record.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-bold text-emerald-900">
                        {record.invoiceNo}
                      </div>
                      <div className="text-xs font-medium text-slate-700">
                        {record.companyName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Date: {record.invoiceDate}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-slate-900">
                        Rs. {formatPlain2(record.totalValue)}
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {daysLeft}d left
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadRecord(record)}
                      className="flex-1 rounded-lg bg-emerald-700 py-2 text-xs font-bold text-white"
                    >
                      Load &amp; Edit
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onDownloadRecord(record)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
