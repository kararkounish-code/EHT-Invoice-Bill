import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Settings, Sparkles, X, KeyRound } from 'lucide-react';
import {
  GEMINI_KEY_STORAGE,
  parseOfflineCommand,
  runGeminiCommand,
} from '../utils/aiAssistant';

const QUICK_COMMANDS = [
  'Select Patton',
  'Change qty kgs to 2500',
  'Set rate to 15',
  'Set truck no to WB11L 5275',
  'Set IGST to 18 and CGST 0 SGST 0',
  'Save invoice to history',
];

export function AiChatPanel({
  messages,
  onSendMessage,
  isBusy,
  geminiKey,
  onSaveGeminiKey,
  compact = false,
  onClose,
}) {
  const [input, setInput] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiKey);
  const endRef = useRef(null);

  useEffect(() => {
    setKeyDraft(geminiKey);
  }, [geminiKey]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isBusy]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isBusy) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ${
        compact ? 'h-[480px] w-full max-w-sm' : 'h-[calc(100vh-140px)] min-h-[500px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-emerald-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700">
            <Bot className="h-4 w-4 text-emerald-100" />
          </div>
          <div>
            <h3 className="text-sm font-bold leading-tight">AI Bill Assistant</h3>
            <p className="text-[11px] text-emerald-200">
              {geminiKey ? 'Offline + Gemini AI Ready' : 'Instant Offline Mode'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Optional Gemini API Key"
            onClick={() => setShowSettings((v) => !v)}
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-800 hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Gemini Key Drawer */}
      {showSettings && (
        <div className="border-b border-slate-200 bg-emerald-50/70 p-3 text-xs">
          <div className="mb-1.5 flex items-center gap-1.5 font-bold text-emerald-950">
            <KeyRound className="h-3.5 w-3.5" />
            Optional Gemini API Key (stored only in your browser)
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="Paste AIza... key (optional)"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
            />
            <button
              type="button"
              onClick={() => {
                onSaveGeminiKey(keyDraft.trim());
                setShowSettings(false);
              }}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white hover:bg-emerald-800"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Quick Chips */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-3 py-2">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => onSendMessage(cmd)}
            className="shrink-0 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-900 transition hover:bg-emerald-50"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-xs ${
                msg.role === 'user'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isBusy && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500">
              <Sparkles className="h-3.5 w-3.5 animate-spin text-emerald-700" />
              Processing...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Type e.g. "Set rate to 15" or "Select Patton"...'
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
        <button
          type="submit"
          disabled={!input.trim() || isBusy}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

export function useAiAssistant({
  invoice,
  companies,
  onSelectCompanyObj,
  onUpdateInvoice,
  onSaveHistory,
  onDownloadPdf,
}) {
  const [geminiKey, setGeminiKey] = useState(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [isBusy, setIsBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text:
        'Hello! I can edit your GST Tax Invoice instantly offline. Try:\n' +
        '• "Select Patton"\n' +
        '• "Change qty kgs to 2500"\n' +
        '• "Set rate to 15"\n' +
        '• "Add row: M16 Hex Bolt, 500 kg, rate 12"\n' +
        '• "Save invoice to history"',
    },
  ]);

  const saveGeminiKey = (val) => {
    setGeminiKey(val);
    try {
      if (val) localStorage.setItem(GEMINI_KEY_STORAGE, val);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch {
      // ignore storage errors
    }
  };

  const applyResult = (result) => {
    if (result.selectedCompany) {
      onSelectCompanyObj(result.selectedCompany);
    } else if (result.patch) {
      onUpdateInvoice(result.patch);
    }

    if (result.action === 'save_history') {
      onSaveHistory(result.patch || invoice);
    } else if (result.action === 'download_pdf') {
      onDownloadPdf();
    }
  };

  const sendMessage = async (text) => {
    setMessages((prev) => [...prev, { role: 'user', text }]);
    const offline = parseOfflineCommand(text, invoice, companies);

    if (offline.handled) {
      applyResult(offline);
      setMessages((prev) => [...prev, { role: 'assistant', text: offline.reply }]);
      return;
    }

    if (geminiKey) {
      setIsBusy(true);
      try {
        const aiResult = await runGeminiCommand(text, invoice, companies, geminiKey);
        applyResult(aiResult);
        setMessages((prev) => [...prev, { role: 'assistant', text: aiResult.reply }]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: `Gemini error: ${err.message}` },
        ]);
      } finally {
        setIsBusy(false);
      }
      return;
    }

    setMessages((prev) => [...prev, { role: 'assistant', text: offline.reply }]);
  };

  return {
    messages,
    sendMessage,
    isBusy,
    geminiKey,
    saveGeminiKey,
  };
}
