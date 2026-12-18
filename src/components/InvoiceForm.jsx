import React from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Save,
  Download,
  Share2,
  RotateCcw,
  Printer,
} from 'lucide-react';
import { formatPlain2, hasNumericValue, hasRowAmount, round2 } from '../utils/calculations';

const COPY_TYPES = [
  'Original for Buyer / Duplicate for Transporter / Triplicate for Supplier',
  'Original for Buyer',
  'Duplicate for Transporter',
  'Triplicate for Supplier',
];

export default function InvoiceForm({
  invoice,
  totals,
  companies,
  selectedCompanyId,
  onSelectCompany,
  onChangeInvoice,
  onSaveHistory,
  onDownloadPdf,
  onShareBill,
  onPrint,
  onResetForm,
  isExporting,
}) {
  const updateField = (field, value) => {
    onChangeInvoice({ ...invoice, [field]: value });
  };

  const updatePartyField = (partyKey, field, value) => {
    onChangeInvoice({
      ...invoice,
      [partyKey]: {
        ...invoice[partyKey],
        [field]: value,
      },
    });
  };

  const copyBilledToShipped = () => {
    onChangeInvoice({
      ...invoice,
      shippedTo: { ...invoice.billedTo },
    });
  };

  const updateItem = (idx, field, value) => {
    const nextItems = invoice.items.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      if (field === 'amount') {
        updated.manualAmount = true;
      } else if (field === 'qtyKgs' || field === 'ratePerKg') {
        updated.manualAmount = false;
        if (hasNumericValue(updated.qtyKgs) && hasNumericValue(updated.ratePerKg)) {
          updated.amount = round2(
            Number(updated.qtyKgs) * Number(updated.ratePerKg)
          );
        } else {
          updated.amount = '';
        }
      }
      return updated;
    });
    onChangeInvoice({
      ...invoice,
      items: nextItems,
      manualRoundOffOverride: false,
      manualTotalOverride: false,
    });
  };

  const addItemRow = () => {
    const nextSl = invoice.items.length + 1;
    onChangeInvoice({
      ...invoice,
      items: [
        ...invoice.items,
        {
          sl: nextSl,
          description: '',
          hsn: '9988',
          qtyPcs: '',
          qtyKgs: '',
          ratePerKg: '',
          amount: '',
          manualAmount: false,
        },
      ],
    });
  };

  const removeItemRow = (idx) => {
    if (invoice.items.length <= 1) return;
    const nextItems = invoice.items
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, sl: i + 1 }));
    onChangeInvoice({
      ...invoice,
      items: nextItems,
      manualRoundOffOverride: false,
      manualTotalOverride: false,
    });
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      {/* Top Bar: Quick Company Selector + Reset */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label
            htmlFor="form-company-select"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-emerald-800"
          >
            Select Company (Auto-Fill)
          </label>
          <select
            id="form-company-select"
            value={selectedCompanyId}
            onChange={(e) => onSelectCompany(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="">-- Choose company to auto-fill --</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={onResetForm}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Blank Bill
        </button>
      </div>

      {/* Invoice Metadata */}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
          Invoice Details
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Invoice No
            </label>
            <input
              type="text"
              value={invoice.invoiceNo}
              onChange={(e) => updateField('invoiceNo', e.target.value)}
              placeholder="EHT/114/26-27"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Invoice Date (DD-MM-YYYY)
            </label>
            <input
              type="text"
              value={invoice.invoiceDate}
              onChange={(e) => updateField('invoiceDate', e.target.value)}
              placeholder="18-12-2026"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Truck No
            </label>
            <input
              type="text"
              value={invoice.truckNo}
              onChange={(e) => updateField('truckNo', e.target.value)}
              placeholder="WB11L 5275"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Reverse Charge
              </label>
              <select
                value={invoice.reverseCharge}
                onChange={(e) => updateField('reverseCharge', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Copy Type
              </label>
              <select
                value={invoice.copyType}
                onChange={(e) => updateField('copyType', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              >
                {COPY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Receiver (Billed To) & Consignee (Shipped To) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
            Receiver (Billed To)
          </h3>
          <input
            type="text"
            value={invoice.billedTo.name}
            onChange={(e) => updatePartyField('billedTo', 'name', e.target.value)}
            placeholder="Company Name"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold outline-none focus:border-emerald-600"
          />
          <textarea
            rows={2}
            value={invoice.billedTo.address}
            onChange={(e) => updatePartyField('billedTo', 'address', e.target.value)}
            placeholder="Address"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={invoice.billedTo.state}
              onChange={(e) => updatePartyField('billedTo', 'state', e.target.value)}
              placeholder="WEST BENGAL, Code - 19"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
            />
            <input
              type="text"
              value={invoice.billedTo.gstin}
              onChange={(e) => updatePartyField('billedTo', 'gstin', e.target.value)}
              placeholder="GSTIN"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              Consignee (Shipped To)
            </h3>
            <button
              type="button"
              onClick={copyBilledToShipped}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-200"
            >
              <Copy className="h-3 w-3" />
              Same as Billed
            </button>
          </div>
          <input
            type="text"
            value={invoice.shippedTo.name}
            onChange={(e) => updatePartyField('shippedTo', 'name', e.target.value)}
            placeholder="Consignee Name"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold outline-none focus:border-emerald-600"
          />
          <textarea
            rows={2}
            value={invoice.shippedTo.address}
            onChange={(e) => updatePartyField('shippedTo', 'address', e.target.value)}
            placeholder="Shipping Address"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={invoice.shippedTo.state}
              onChange={(e) => updatePartyField('shippedTo', 'state', e.target.value)}
              placeholder="WEST BENGAL, Code - 19"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
            />
            <input
              type="text"
              value={invoice.shippedTo.gstin}
              onChange={(e) => updatePartyField('shippedTo', 'gstin', e.target.value)}
              placeholder="GSTIN"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Items Editor */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Line Items (Job Work)
          </h3>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Row
          </button>
        </div>

        <div className="space-y-3">
          {invoice.items.map((item, idx) => {
            const rowReady = hasRowAmount(item);
            const computedAmount = item.manualAmount
              ? item.amount ?? ''
              : rowReady
              ? round2(Number(item.qtyKgs) * Number(item.ratePerKg))
              : '';

            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">
                    Row #{item.sl || idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    disabled={invoice.items.length <= 1}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) => updateItem(idx, 'description', e.target.value)}
                  placeholder="Description of service/goods"
                  className="mb-2.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium outline-none focus:border-emerald-600"
                />

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <div>
                    <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                      HSN/SAC
                    </label>
                    <input
                      type="text"
                      value={item.hsn}
                      onChange={(e) => updateItem(idx, 'hsn', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                      Qty Pcs
                    </label>
                    <input
                      type="text"
                      value={item.qtyPcs}
                      onChange={(e) => updateItem(idx, 'qtyPcs', e.target.value)}
                      placeholder="e.g. 27 Bags"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                      Qty Kgs
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={item.qtyKgs}
                      onChange={(e) => updateItem(idx, 'qtyKgs', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                      Rate/Kg
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={item.ratePerKg}
                      onChange={(e) => updateItem(idx, 'ratePerKg', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="mb-0.5 block text-[11px] font-medium text-slate-600">
                      Amount Rs.
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={computedAmount}
                      onChange={(e) => updateItem(idx, 'amount', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GST & Round-Off Section */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
            Taxes &amp; Totals (Auto Math.ceil Round-Up)
          </h3>
          {(invoice.manualRoundOffOverride || invoice.manualTotalOverride) && (
            <button
              type="button"
              onClick={() =>
                onChangeInvoice({
                  ...invoice,
                  manualRoundOffOverride: false,
                  manualTotalOverride: false,
                })
              }
              className="text-[11px] font-semibold text-emerald-700 underline hover:text-emerald-900"
            >
              Restore Auto Round-Up
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              CGST (%)
            </label>
            <input
              type="number"
              step="any"
              value={invoice.cgstRate}
              onChange={(e) =>
                onChangeInvoice({
                  ...invoice,
                  cgstRate: e.target.value,
                  manualRoundOffOverride: false,
                  manualTotalOverride: false,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              SGST (%)
            </label>
            <input
              type="number"
              step="any"
              value={invoice.sgstRate}
              onChange={(e) =>
                onChangeInvoice({
                  ...invoice,
                  sgstRate: e.target.value,
                  manualRoundOffOverride: false,
                  manualTotalOverride: false,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              IGST (%)
            </label>
            <input
              type="number"
              step="any"
              value={invoice.igstRate}
              onChange={(e) =>
                onChangeInvoice({
                  ...invoice,
                  igstRate: e.target.value,
                  manualRoundOffOverride: false,
                  manualTotalOverride: false,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Rounded off (Rs.)
            </label>
            <input
              type="number"
              step="0.01"
              value={
                invoice.manualRoundOffOverride
                  ? invoice.manualRoundOff
                  : totals.hasCalculated
                  ? formatPlain2(totals.roundOff)
                  : ''
              }
              onChange={(e) =>
                onChangeInvoice({
                  ...invoice,
                  manualRoundOffOverride: true,
                  manualTotalOverride: false,
                  manualRoundOff: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Total Invoice Value (Rs.)
            </label>
            <input
              type="number"
              step="0.01"
              value={
                invoice.manualTotalOverride
                  ? invoice.manualTotalValue
                  : totals.hasCalculated
                  ? formatPlain2(totals.totalValue)
                  : ''
              }
              onChange={(e) =>
                onChangeInvoice({
                  ...invoice,
                  manualTotalOverride: true,
                  manualRoundOffOverride: false,
                  manualTotalValue: e.target.value,
                })
              }
              className="w-full rounded-lg border border-emerald-400 bg-white px-3 py-1.5 text-sm font-bold text-emerald-950 outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-emerald-200">
          <span className="font-semibold text-emerald-900">In Words: </span>
          {totals.hasCalculated ? totals.amountInWords : ''}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
        <button
          type="button"
          onClick={onSaveHistory}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
        >
          <Save className="h-4 w-4" />
          Save History
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
        >
          <Printer className="h-4 w-4" />
          Print A4
        </button>

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {isExporting ? 'Exporting...' : 'Download PDF'}
        </button>

        <button
          type="button"
          onClick={onShareBill}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-green-700 disabled:opacity-60"
        >
          <Share2 className="h-4 w-4" />
          Share Bill
        </button>
      </div>
    </div>
  );
}
