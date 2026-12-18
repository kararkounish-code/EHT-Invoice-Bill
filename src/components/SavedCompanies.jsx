import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  RotateCcw,
  X,
  Copy,
} from 'lucide-react';
import { createCompanyId } from '../data/companies';
import { round2 } from '../utils/calculations';

const EMPTY_COMPANY = {
  id: '',
  name: '',
  billedTo: {
    name: '',
    address: '',
    state: 'WEST BENGAL, Code - 19',
    gstin: '',
  },
  shippedTo: {
    name: '',
    address: '',
    state: 'WEST BENGAL, Code - 19',
    gstin: '',
  },
  defaultItems: [
    {
      sl: 1,
      description: '',
      hsn: '9988',
      qtyPcs: '',
      qtyKgs: 0,
      ratePerKg: 0,
      amount: 0,
    },
  ],
};

export function CompanyModal({ isOpen, initialCompany, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_COMPANY);

  useEffect(() => {
    if (isOpen) {
      if (initialCompany) {
        setForm(JSON.parse(JSON.stringify(initialCompany)));
      } else {
        setForm(JSON.parse(JSON.stringify(EMPTY_COMPANY)));
      }
    }
  }, [isOpen, initialCompany]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialCompany?.id);

  const handleNameChange = (val) => {
    setForm((prev) => ({
      ...prev,
      name: val,
      billedTo: {
        ...prev.billedTo,
        name: prev.billedTo.name === prev.name || !prev.billedTo.name ? val : prev.billedTo.name,
      },
      shippedTo: {
        ...prev.shippedTo,
        name: prev.shippedTo.name === prev.name || !prev.shippedTo.name ? val : prev.shippedTo.name,
      },
    }));
  };

  const updateParty = (key, field, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const updateItem = (idx, field, value) => {
    setForm((prev) => {
      const nextItems = prev.defaultItems.map((it, i) => {
        if (i !== idx) return it;
        const updated = { ...it, [field]: value };
        if (field === 'qtyKgs' || field === 'ratePerKg') {
          updated.amount = round2(
            (Number(updated.qtyKgs) || 0) * (Number(updated.ratePerKg) || 0)
          );
        }
        return updated;
      });
      return { ...prev, defaultItems: nextItems };
    });
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      defaultItems: [
        ...prev.defaultItems,
        {
          sl: prev.defaultItems.length + 1,
          description: '',
          hsn: '9988',
          qtyPcs: '',
          qtyKgs: 0,
          ratePerKg: 0,
          amount: 0,
        },
      ],
    }));
  };

  const removeItem = (idx) => {
    if (form.defaultItems.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      defaultItems: prev.defaultItems
        .filter((_, i) => i !== idx)
        .map((it, i) => ({ ...it, sl: i + 1 })),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim() || form.billedTo.name.trim();
    if (!trimmedName) return;

    const payload = {
      ...form,
      id: form.id || createCompanyId(trimmedName),
      name: trimmedName,
      billedTo: {
        ...form.billedTo,
        name: form.billedTo.name.trim() || trimmedName,
      },
      shippedTo: {
        ...form.shippedTo,
        name: form.shippedTo.name.trim() || form.billedTo.name.trim() || trimmedName,
      },
      defaultItems: form.defaultItems.map((it, i) => ({
        ...it,
        sl: i + 1,
        qtyKgs: Number(it.qtyKgs) || 0,
        ratePerKg: Number(it.ratePerKg) || 0,
        amount: round2(
          Number(it.amount) || (Number(it.qtyKgs) || 0) * (Number(it.ratePerKg) || 0)
        ),
      })),
    };
    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {isEditing ? 'Edit Saved Company' : 'Add New Company'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Company Display Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. ABC ENGINEERING PVT. LTD."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <h3 className="text-xs font-bold uppercase text-emerald-900">Billed To</h3>
              <input
                type="text"
                value={form.billedTo.name}
                onChange={(e) => updateParty('billedTo', 'name', e.target.value)}
                placeholder="Billed To Name"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={form.billedTo.address}
                onChange={(e) => updateParty('billedTo', 'address', e.target.value)}
                placeholder="Address"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={form.billedTo.state}
                onChange={(e) => updateParty('billedTo', 'state', e.target.value)}
                placeholder="WEST BENGAL, Code - 19"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={form.billedTo.gstin}
                onChange={(e) => updateParty('billedTo', 'gstin', e.target.value)}
                placeholder="GSTIN"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase text-emerald-900">Shipped To</h3>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      shippedTo: { ...prev.billedTo },
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                >
                  <Copy className="h-3 w-3" />
                  Copy Billed To
                </button>
              </div>
              <input
                type="text"
                value={form.shippedTo.name}
                onChange={(e) => updateParty('shippedTo', 'name', e.target.value)}
                placeholder="Shipped To Name"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={form.shippedTo.address}
                onChange={(e) => updateParty('shippedTo', 'address', e.target.value)}
                placeholder="Shipping Address"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={form.shippedTo.state}
                onChange={(e) => updateParty('shippedTo', 'state', e.target.value)}
                placeholder="WEST BENGAL, Code - 19"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={form.shippedTo.gstin}
                onChange={(e) => updateParty('shippedTo', 'gstin', e.target.value)}
                placeholder="GSTIN"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs uppercase"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                Default Invoice Item(s)
              </h3>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Default Row
              </button>
            </div>

            <div className="space-y-3">
              {form.defaultItems.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Row #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={form.defaultItems.length <= 1}
                      className="text-xs font-medium text-rose-600 disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) => updateItem(idx, 'description', e.target.value)}
                    placeholder="Description"
                    className="mb-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <input
                      type="text"
                      value={item.hsn}
                      onChange={(e) => updateItem(idx, 'hsn', e.target.value)}
                      placeholder="HSN (9988)"
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={item.qtyPcs}
                      onChange={(e) => updateItem(idx, 'qtyPcs', e.target.value)}
                      placeholder="Qty Pcs"
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="any"
                      value={item.qtyKgs}
                      onChange={(e) => updateItem(idx, 'qtyKgs', e.target.value)}
                      placeholder="Qty Kgs"
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="any"
                      value={item.ratePerKg}
                      onChange={(e) => updateItem(idx, 'ratePerKg', e.target.value)}
                      placeholder="Rate/Kg"
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="any"
                      value={item.amount}
                      onChange={(e) => updateItem(idx, 'amount', e.target.value)}
                      placeholder="Amount"
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
            >
              {isEditing ? 'Update Company' : 'Save Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SavedCompanies({
  companies,
  onSelectForInvoice,
  onOpenAddModal,
  onOpenEditModal,
  onDeleteCompany,
  onResetDefaults,
}) {
  const [query, setQuery] = useState('');

  const filtered = companies.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.billedTo?.gstin || '').toLowerCase().includes(q) ||
      (c.billedTo?.address || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Building2 className="h-5 w-5 text-emerald-700" />
            Saved Companies ({companies.length})
          </h2>
          <p className="text-xs text-slate-500">
            Pre-loaded with 10 clients and synced with localStorage. Changes persist across reloads.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset 10 Defaults
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Add Company
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search company name, GSTIN, or address..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((company) => (
          <div
            key={company.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
          >
            <div>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{company.name}</h3>
                  <span className="mt-0.5 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    GSTIN: {company.billedTo?.gstin || 'N/A'}
                  </span>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {company.defaultItems?.length || 0} item(s)
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p>
                  <strong className="text-slate-800">Billed To:</strong>{' '}
                  {company.billedTo?.address}
                </p>
                <p>
                  <strong className="text-slate-800">Shipped To:</strong>{' '}
                  {company.shippedTo?.address}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => onSelectForInvoice(company)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Load into Invoice
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenEditModal(company)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCompany(company.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No companies matched &quot;{query}&quot;.
        </div>
      )}
    </div>
  );
}
