import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Bot, FileText, Eye, Edit3, CheckCircle2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import InvoiceForm from './components/InvoiceForm';
import InvoicePreview, { InvoiceSheet } from './components/InvoicePreview';
import SavedCompanies, { CompanyModal } from './components/SavedCompanies';
import InvoiceHistory from './components/InvoiceHistory';
import { AiChatPanel, useAiAssistant } from './components/AiAssistant';
import {
  loadCompanies,
  saveCompanies,
  resetDefaultCompanies,
} from './data/companies';
import { computeInvoiceTotals } from './utils/calculations';
import {
  loadAndCleanHistory,
  saveInvoiceToHistory,
  deleteHistoryRecord,
} from './utils/history';
import { downloadInvoicePdf, shareInvoiceBill } from './utils/pdfAndShare';

function buildInvoiceFromCompany(company, prevInvoice = null) {
  return {
    historyId: null,
    invoiceNo: prevInvoice?.invoiceNo || 'EHT/114/26-27',
    invoiceDate: '',
    truckNo: prevInvoice?.truckNo || '',
    reverseCharge: 'No',
    copyType:
      prevInvoice?.copyType ||
      'Original for Buyer / Duplicate for Transporter / Triplicate for Supplier',
    billedTo: { ...company.billedTo },
    shippedTo: { ...company.shippedTo },
    items: (company.defaultItems || []).map((item, idx) => ({
      sl: idx + 1,
      description: item.description || '',
      hsn: item.hsn || '9988',
      qtyPcs: '',
      qtyKgs: '',
      ratePerKg: item.ratePerKg ?? '',
      amount: '',
      manualAmount: false,
    })),
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 0,
    manualRoundOffOverride: false,
    manualTotalOverride: false,
    manualRoundOff: 0,
    manualTotalValue: 0,
  };
}

function buildBlankInvoice() {
  return {
    historyId: null,
    invoiceNo: 'EHT/114/26-27',
    invoiceDate: '',
    truckNo: '',
    reverseCharge: 'No',
    copyType: 'Original for Buyer / Duplicate for Transporter / Triplicate for Supplier',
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
    items: [
      {
        sl: 1,
        description: '',
        hsn: '9988',
        qtyPcs: '',
        qtyKgs: '',
        ratePerKg: '',
        amount: '',
        manualAmount: false,
      },
    ],
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 0,
    manualRoundOffOverride: false,
    manualTotalOverride: false,
    manualRoundOff: 0,
    manualTotalValue: 0,
  };
}

export default function App() {
  const [companies, setCompanies] = useState(() => loadCompanies());
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => {
    const initial = loadCompanies();
    return initial[0]?.id || '';
  });
  const [invoice, setInvoice] = useState(() => {
    const initial = loadCompanies();
    return initial[0] ? buildInvoiceFromCompany(initial[0]) : buildBlankInvoice();
  });

  // Automatically cleans records older than 365 days on load
  const [history, setHistory] = useState(() => loadAndCleanHistory());

  const [activeTab, setActiveTab] = useState('create');
  const [mobileView, setMobileView] = useState('edit'); // 'edit' | 'preview'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [floatingChatOpen, setFloatingChatOpen] = useState(false);

  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);

  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState(null);

  // Off-screen unscaled A4 DOM node for crisp PDF generation & printing
  const exportSheetRef = useRef(null);
  const [pdfRenderOverride, setPdfRenderOverride] = useState(null);

  const totals = useMemo(() => computeInvoiceTotals(invoice), [invoice]);
  const exportInvoice = pdfRenderOverride?.invoice || invoice;
  const exportTotals = pdfRenderOverride?.totals || totals;

  const showToast = (message) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSelectCompanyByObj = (company) => {
    if (!company) return;
    setSelectedCompanyId(company.id);
    setInvoice((prev) => buildInvoiceFromCompany(company, prev));
    showToast(`Loaded ${company.name}`);
  };

  const handleSelectCompanyById = (companyId) => {
    setSelectedCompanyId(companyId);
    if (!companyId) return;
    const found = companies.find((c) => c.id === companyId);
    if (found) {
      handleSelectCompanyByObj(found);
    }
  };

  const handleSaveHistory = (targetInvoice = invoice) => {
    const computed = computeInvoiceTotals(targetInvoice);
    const { history: nextHistory, savedRecord } = saveInvoiceToHistory(
      targetInvoice,
      computed.totalValue
    );
    setHistory(nextHistory);
    setInvoice((prev) => ({ ...prev, historyId: savedRecord.id }));
    showToast(`Saved ${savedRecord.invoiceNo} to 1-year history`);
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      setPdfRenderOverride(null);
      await new Promise((r) => setTimeout(r, 60));
      const filename = await downloadInvoicePdf(exportSheetRef.current, invoice);
      // Auto-save when clicking Download PDF
      const { history: nextHistory, savedRecord } = saveInvoiceToHistory(
        invoice,
        totals.totalValue
      );
      setHistory(nextHistory);
      setInvoice((prev) => ({ ...prev, historyId: savedRecord.id }));
      showToast(`Downloaded ${filename} & saved to history`);
    } catch (err) {
      console.error(err);
      showToast('Failed to export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareBill = async () => {
    setIsExporting(true);
    try {
      setPdfRenderOverride(null);
      await new Promise((r) => setTimeout(r, 60));
      const result = await shareInvoiceBill(exportSheetRef.current, invoice, totals);
      if (result.mode === 'native-share') {
        showToast('Shared PDF via device share sheet');
      } else if (result.mode === 'whatsapp-fallback') {
        showToast(`Downloaded ${result.filename} & opened WhatsApp Web`);
      }
    } catch (err) {
      console.error(err);
      showToast('Could not share bill. Try downloading PDF instead.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadHistoryRecord = async (record) => {
    setIsExporting(true);
    try {
      const recTotals = computeInvoiceTotals(record.invoice);
      setPdfRenderOverride({ invoice: record.invoice, totals: recTotals });
      await new Promise((r) => setTimeout(r, 80));
      const filename = await downloadInvoicePdf(exportSheetRef.current, record.invoice);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      console.error(err);
      showToast('Failed to export history PDF.');
    } finally {
      setPdfRenderOverride(null);
      setIsExporting(false);
    }
  };

  const handleSaveCompany = (companyObj) => {
    setCompanies((prev) => {
      const exists = prev.some((c) => c.id === companyObj.id);
      const next = exists
        ? prev.map((c) => (c.id === companyObj.id ? companyObj : c))
        : [...prev, companyObj];
      saveCompanies(next);
      return next;
    });
    setCompanyModalOpen(false);
    setEditingCompany(null);
    showToast(`Saved company ${companyObj.name}`);
  };

  const handleDeleteCompany = (companyId) => {
    const target = companies.find((c) => c.id === companyId);
    if (!target) return;
    if (!window.confirm(`Delete "${target.name}" from saved companies?`)) return;
    const next = companies.filter((c) => c.id !== companyId);
    saveCompanies(next);
    setCompanies(next);
    if (selectedCompanyId === companyId) setSelectedCompanyId('');
    showToast(`Deleted ${target.name}`);
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Restore the 10 pre-loaded Efficient Heat Treater companies?')) {
      return;
    }
    const reset = resetDefaultCompanies();
    setCompanies(reset);
    showToast('Restored 10 default companies');
  };

  const ai = useAiAssistant({
    invoice,
    companies,
    onSelectCompanyObj: (c) => {
      handleSelectCompanyByObj(c);
      setActiveTab('create');
    },
    onUpdateInvoice: (nextInv) => setInvoice(nextInv),
    onSaveHistory: handleSaveHistory,
    onDownloadPdf: handleDownloadPdf,
  });

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      {/* Left Emerald Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        companies={companies}
        selectedCompanyId={selectedCompanyId}
        onSelectCompany={handleSelectCompanyById}
        onOpenAddCompany={() => {
          setEditingCompany(null);
          setCompanyModalOpen(true);
        }}
        historyCount={history.length}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="no-print flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-emerald-900/20 bg-emerald-950 px-4 py-3 text-white shadow-sm lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/eht-logo.png"
              alt="EHT"
              className="h-7 w-7 rounded bg-white p-0.5 object-contain"
            />
            <span className="text-sm font-bold tracking-tight">Efficient Heat Treater</span>
          </div>
          <button
            type="button"
            onClick={() => setFloatingChatOpen((v) => !v)}
            aria-label="Toggle AI Assistant"
            className="rounded-lg bg-emerald-800 p-1.5 text-emerald-100"
          >
            <Bot className="h-5 w-5" />
          </button>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl ring-1 ring-emerald-400/40">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            {toast}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1520px] flex-1 p-3 sm:p-5 lg:p-6">
          {activeTab === 'create' && (
            <div className="space-y-4">
              {/* Mobile Edit / Preview Switch */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileView('edit')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mobileView === 'edit'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Form
                </button>
                <button
                  type="button"
                  onClick={() => setMobileView('preview')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mobileView === 'preview'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview Bill
                </button>
              </div>

              {/* Desktop 2-column / Mobile switched */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div
                  className={`lg:col-span-5 xl:col-span-5 ${
                    mobileView === 'edit' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <InvoiceForm
                    invoice={invoice}
                    totals={totals}
                    companies={companies}
                    selectedCompanyId={selectedCompanyId}
                    onSelectCompany={handleSelectCompanyById}
                    onChangeInvoice={setInvoice}
                    onSaveHistory={() => handleSaveHistory(invoice)}
                    onDownloadPdf={handleDownloadPdf}
                    onShareBill={handleShareBill}
                    onPrint={() => window.print()}
                    onResetForm={() => {
                      setSelectedCompanyId('');
                      setInvoice(buildBlankInvoice());
                      showToast('Started new blank invoice');
                    }}
                    isExporting={isExporting}
                  />
                </div>

                <div
                  className={`lg:col-span-7 xl:col-span-7 ${
                    mobileView === 'preview' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="rounded-2xl border border-slate-200 bg-slate-200/70 p-3 sm:p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <FileText className="h-4 w-4 text-emerald-700" />
                        Live A4 Tax Invoice Preview
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {invoice.invoiceNo}
                        {totals.hasCalculated ? ` • Rs. ${totals.totalValue.toFixed(2)}` : ''}
                      </span>
                    </div>
                    <InvoicePreview invoice={invoice} totals={totals} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'companies' && (
            <SavedCompanies
              companies={companies}
              onSelectForInvoice={(company) => {
                handleSelectCompanyByObj(company);
                setActiveTab('create');
              }}
              onOpenAddModal={() => {
                setEditingCompany(null);
                setCompanyModalOpen(true);
              }}
              onOpenEditModal={(company) => {
                setEditingCompany(company);
                setCompanyModalOpen(true);
              }}
              onDeleteCompany={handleDeleteCompany}
              onResetDefaults={handleResetDefaults}
            />
          )}

          {activeTab === 'history' && (
            <InvoiceHistory
              history={history}
              onLoadRecord={(record) => {
                setInvoice(JSON.parse(JSON.stringify(record.invoice)));
                setSelectedCompanyId('');
                setActiveTab('create');
                showToast(`Loaded ${record.invoiceNo}`);
              }}
              onDownloadRecord={handleDownloadHistoryRecord}
              onDeleteRecord={(id) => {
                const next = deleteHistoryRecord(id);
                setHistory(next);
                showToast('Deleted invoice from history');
              }}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'assistant' && (
            <div className="mx-auto max-w-3xl">
              <AiChatPanel
                messages={ai.messages}
                onSendMessage={ai.sendMessage}
                isBusy={ai.isBusy}
                geminiKey={ai.geminiKey}
                onSaveGeminiKey={ai.saveGeminiKey}
              />
            </div>
          )}
        </main>
      </div>

      {/* Floating AI Assistant Button + Popup (hidden on dedicated assistant tab) */}
      {activeTab !== 'assistant' && (
        <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
          {floatingChatOpen && (
            <AiChatPanel
              compact
              messages={ai.messages}
              onSendMessage={ai.sendMessage}
              isBusy={ai.isBusy}
              geminiKey={ai.geminiKey}
              onSaveGeminiKey={ai.saveGeminiKey}
              onClose={() => setFloatingChatOpen(false)}
            />
          )}
          <button
            type="button"
            onClick={() => setFloatingChatOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-4 py-3 text-xs font-bold text-white shadow-xl ring-2 ring-emerald-400/30 transition hover:bg-emerald-900"
          >
            <Bot className="h-4 w-4 text-emerald-300" />
            <span>{floatingChatOpen ? 'Close Assistant' : 'AI Bill Assistant'}</span>
          </button>
        </div>
      )}

      {/* Company Add/Edit Modal */}
      <CompanyModal
        isOpen={companyModalOpen}
        initialCompany={editingCompany}
        onClose={() => {
          setCompanyModalOpen(false);
          setEditingCompany(null);
        }}
        onSave={handleSaveCompany}
      />

      {/* Off-screen 1:1 A4 sheet for crisp PDF capture + Print */}
      <div
        className="print-only-sheet"
        style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}
      >
        <InvoiceSheet
          ref={exportSheetRef}
          invoice={exportInvoice}
          totals={exportTotals}
        />
      </div>
    </div>
  );
}
