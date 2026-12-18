import React from 'react';
import {
  FileText,
  Building2,
  History,
  Bot,
  X,
  PlusCircle,
  ChevronDown,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'create', label: 'Create Invoice', icon: FileText },
  { id: 'companies', label: 'Saved Companies', icon: Building2 },
  { id: 'history', label: 'Invoice History', icon: History },
  { id: 'assistant', label: 'AI Bill Assistant', icon: Bot },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  companies,
  selectedCompanyId,
  onSelectCompany,
  onOpenAddCompany,
  historyCount,
  mobileOpen,
  onCloseMobile,
}) {
  const content = (
    <div className="flex h-full w-72 flex-col bg-emerald-950 text-emerald-50 shadow-2xl">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-emerald-800/70 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-md ring-2 ring-emerald-400/30">
            <img
              src="/eht-logo.png"
              alt="Efficient Heat Treater Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-white">
              Efficient Heat Treater
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
              TAX INVOICE
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-emerald-300 hover:bg-emerald-900 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Company Selector */}
      <div className="border-b border-emerald-800/70 px-4 py-4">
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="sidebar-company-select"
            className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300"
          >
            Select Company
          </label>
          <button
            type="button"
            onClick={() => {
              onOpenAddCompany();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-800/80 hover:text-white"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        <div className="relative">
          <select
            id="sidebar-company-select"
            value={selectedCompanyId}
            onChange={(e) => {
              onSelectCompany(e.target.value);
              if (activeTab !== 'create') onSelectTab('create');
              onCloseMobile();
            }}
            className="w-full appearance-none rounded-lg border border-emerald-700/80 bg-emerald-900/90 py-2.5 pl-3 pr-8 text-xs font-medium text-white shadow-inner outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/30"
          >
            <option value="">-- Choose a company --</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id} className="bg-emerald-950 text-white">
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300" />
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
                  : 'text-emerald-100/85 hover:bg-emerald-900/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-white' : 'text-emerald-300'
                  }`}
                />
                {item.label}
              </span>
              {item.id === 'companies' && (
                <span className="rounded-full bg-emerald-800/90 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {companies.length}
                </span>
              )}
              {item.id === 'history' && (
                <span className="rounded-full bg-emerald-800/90 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-emerald-800/70 px-5 py-4">
        <div className="flex items-center justify-between rounded-xl bg-emerald-900/50 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <span className="text-xs font-semibold tracking-wide text-emerald-100">
              By - Kounish Karar
            </span>
          </div>
          <span className="text-[10px] font-medium text-emerald-300/80">GST</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="no-print hidden lg:block lg:shrink-0">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
