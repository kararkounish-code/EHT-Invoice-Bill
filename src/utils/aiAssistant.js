import { round2 } from './calculations.js';

export const GEMINI_KEY_STORAGE = 'eht_gemini_api_key';

function findCompanyMatch(query, companies) {
  const clean = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;

  // Exact or substring match
  let match = companies.find((c) => c.name.toLowerCase() === clean);
  if (match) return match;

  match = companies.find((c) => c.name.toLowerCase().includes(clean));
  if (match) return match;

  // Word-level score
  const tokens = clean.split(' ').filter((t) => t.length >= 2);
  let best = null;
  let bestScore = 0;
  for (const company of companies) {
    const nameLower = company.name.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (nameLower.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = company;
    }
  }
  return bestScore > 0 ? best : null;
}

function recalcItem(item) {
  const qtyKgs = Number(item.qtyKgs) || 0;
  const ratePerKg = Number(item.ratePerKg) || 0;
  return {
    ...item,
    manualAmount: false,
    amount: round2(qtyKgs * ratePerKg),
  };
}

/**
 * Offline deterministic parser for natural bill commands.
 * Returns { handled, reply, patch, action, selectCompany }
 */
export function parseOfflineCommand(input, invoice, companies) {
  const raw = (input || '').trim();
  if (!raw) {
    return { handled: false, reply: 'Please enter a command.' };
  }

  const lower = raw.toLowerCase();
  const changes = [];
  let nextInvoice = JSON.parse(JSON.stringify(invoice));
  let action = null;
  let selectedCompany = null;

  // 1. Help command
  if (/^(help|\?|commands|what can you do)$/i.test(lower)) {
    return {
      handled: true,
      reply:
        'Try commands like:\n' +
        '• "Select Patton" or "Load Amik Metals"\n' +
        '• "Change qty kgs to 2500" or "Set row 2 qty kgs to 800"\n' +
        '• "Set rate to 15" or "Set qty pcs to 40 Bags"\n' +
        '• "Set invoice no to EHT/115/26-27"\n' +
        '• "Set date to 18-12-2026"\n' +
        '• "Set truck no to WB11L 5275"\n' +
        '• "Set IGST to 18 and CGST 0 SGST 0"\n' +
        '• "Add row: M16 Hex Bolt, 500 kg, rate 12"\n' +
        '• "Remove row 2"\n' +
        '• "Save invoice to history" or "Download PDF"',
    };
  }

  // 2. Save / Download action commands
  if (/\b(save\b.*\bhistory|save invoice|save bill)\b/i.test(lower)) {
    action = 'save_history';
    changes.push('Saved current invoice to 1-year history');
  }
  if (/\b(download\s*pdf|export\s*pdf|make\s*pdf)\b/i.test(lower)) {
    action = 'download_pdf';
    changes.push('Triggered PDF download');
  }

  // 3. Company selection: "Select Patton", "Load Amik Metals", "Switch to Hob"
  const companyMatchCmd = raw.match(/^(?:select|load|choose|switch(?:\s+to)?|use)\s+(?:company\s+)?(.+)$/i);
  if (companyMatchCmd && !/\b(row|rate|qty|igst|cgst|sgst|invoice|truck|date)\b/i.test(companyMatchCmd[1])) {
    const matched = findCompanyMatch(companyMatchCmd[1], companies);
    if (matched) {
      selectedCompany = matched;
      return {
        handled: true,
        selectedCompany: matched,
        action,
        reply: `Loaded company **${matched.name}** with Billed To, Shipped To, and ${matched.defaultItems.length} default item(s).`,
      };
    }
    return {
      handled: true,
      reply: `I couldn't find a saved company matching "${companyMatchCmd[1]}". Available companies: ${companies
        .map((c) => c.name)
        .join(', ')}.`,
    };
  }

  // 4. Add row command: "Add row: M16 Hex Bolt, 500 kg, rate 12" or "Add row M16 Hex Bolt 500 kg rate 12"
  const addRowMatch = raw.match(/^add\s+(?:item|row)\s*:?\s*(.+)$/i);
  if (addRowMatch) {
    const body = addRowMatch[1].trim();
    const parts = body.split(',').map((p) => p.trim()).filter(Boolean);

    let description = body;
    let qtyKgs = 0;
    let ratePerKg = 0;
    let qtyPcs = '';
    let hsn = '9988';

    // Extract qty kgs and rate from text regardless of comma format
    const kgsMatch = body.match(/(\d+(?:\.\d+)?)\s*(?:kgs?|kg)\b/i);
    if (kgsMatch) qtyKgs = parseFloat(kgsMatch[1]);

    const rateMatch = body.match(/(?:rate|@|rs\.?)\s*(?:to|is|=|:)?\s*(\d+(?:\.\d+)?)/i);
    if (rateMatch) ratePerKg = parseFloat(rateMatch[1]);

    const pcsMatch = body.match(/(\d+\s*(?:bags?|pcs?|nos?))/i);
    if (pcsMatch) qtyPcs = pcsMatch[1];

    if (parts.length > 1) {
      description = parts[0];
    } else {
      description = body
        .replace(/(\d+(?:\.\d+)?)\s*(?:kgs?|kg)\b/gi, '')
        .replace(/(?:rate|@)\s*(?:to|is|=|:)?\s*\d+(?:\.\d+)?/gi, '')
        .replace(/,\s*$/g, '')
        .trim();
    }

    const nextSl = nextInvoice.items.length + 1;
    const newItem = recalcItem({
      sl: nextSl,
      description: description || `Item ${nextSl}`,
      hsn,
      qtyPcs,
      qtyKgs,
      ratePerKg,
      amount: 0,
    });

    nextInvoice.items = [...nextInvoice.items, newItem];
    changes.push(
      `Added row ${nextSl}: "${newItem.description}" (${newItem.qtyKgs} kg × ₹${newItem.ratePerKg} = ₹${newItem.amount.toFixed(2)})`
    );
  }

  // 5. Remove row command: "Remove row 2" / "Delete item 2"
  const removeRowMatch = lower.match(/\b(?:remove|delete)\s+(?:row|item)\s+(\d+)\b/);
  if (removeRowMatch) {
    const idx = parseInt(removeRowMatch[1], 10) - 1;
    if (idx >= 0 && idx < nextInvoice.items.length) {
      if (nextInvoice.items.length === 1) {
        return {
          handled: true,
          reply: 'Cannot remove the only remaining row. You can edit its values instead.',
        };
      }
      const removed = nextInvoice.items[idx];
      nextInvoice.items = nextInvoice.items
        .filter((_, i) => i !== idx)
        .map((it, i) => ({ ...it, sl: i + 1 }));
      changes.push(`Removed row ${idx + 1} (${removed.description.split('\n')[0]})`);
    } else {
      return {
        handled: true,
        reply: `Row ${idx + 1} does not exist (current rows: ${nextInvoice.items.length}).`,
      };
    }
  }

  // 6. Invoice No
  const invNoMatch = raw.match(/\b(?:invoice\s*(?:no|number)|bill\s*(?:no|number))\s*(?:to|is|=|:)?\s*([A-Za-z0-9/_-]+)/i);
  if (invNoMatch) {
    nextInvoice.invoiceNo = invNoMatch[1].trim();
    changes.push(`Invoice No → ${nextInvoice.invoiceNo}`);
  }

  // 7. Invoice Date
  const dateMatch = raw.match(/\b(?:invoice\s*)?date\s*(?:to|is|=|:)?\s*(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/i);
  if (dateMatch) {
    nextInvoice.invoiceDate = dateMatch[1].replace(/\//g, '-');
    changes.push(`Invoice Date → ${nextInvoice.invoiceDate}`);
  }

  // 8. Truck No
  const truckMatch = raw.match(/\b(?:truck\s*(?:no|number)?|vehicle\s*(?:no|number)?)\s*(?:to|is|=|:)?\s*([A-Za-z0-9 -]{4,20})/i);
  if (truckMatch) {
    nextInvoice.truckNo = truckMatch[1].trim().toUpperCase();
    changes.push(`Truck No → ${nextInvoice.truckNo}`);
  }

  // 9. Reverse Charge
  const rcmMatch = lower.match(/\breverse\s*charge\s*(?:to|is|=|:)?\s*(yes|no)\b/);
  if (rcmMatch) {
    nextInvoice.reverseCharge = rcmMatch[1] === 'yes' ? 'Yes' : 'No';
    changes.push(`Reverse Charge → ${nextInvoice.reverseCharge}`);
  }

  // 10. Copy label
  if (/\bduplicate\b/i.test(lower)) {
    nextInvoice.copyType = 'Duplicate for Transporter';
    changes.push('Copy Type → Duplicate for Transporter');
  } else if (/\btriplicate\b/i.test(lower)) {
    nextInvoice.copyType = 'Triplicate for Supplier';
    changes.push('Copy Type → Triplicate for Supplier');
  } else if (/\boriginal\b/i.test(lower)) {
    nextInvoice.copyType = 'Original for Buyer';
    changes.push('Copy Type → Original for Buyer');
  }

  // 11. Taxes: CGST, SGST, IGST (supports compound "Set IGST to 18 and CGST 0 SGST 0")
  const cgstMatch = lower.match(/\bcgst\s*(?:to|is|=|:|@)?\s*(\d+(?:\.\d+)?)\s*%?/);
  if (cgstMatch) {
    nextInvoice.cgstRate = parseFloat(cgstMatch[1]);
    nextInvoice.manualRoundOffOverride = false;
    nextInvoice.manualTotalOverride = false;
    changes.push(`CGST → ${nextInvoice.cgstRate}%`);
  }
  const sgstMatch = lower.match(/\bsgst\s*(?:to|is|=|:|@)?\s*(\d+(?:\.\d+)?)\s*%?/);
  if (sgstMatch) {
    nextInvoice.sgstRate = parseFloat(sgstMatch[1]);
    nextInvoice.manualRoundOffOverride = false;
    nextInvoice.manualTotalOverride = false;
    changes.push(`SGST → ${nextInvoice.sgstRate}%`);
  }
  const igstMatch = lower.match(/\bigst\s*(?:to|is|=|:|@)?\s*(\d+(?:\.\d+)?)\s*%?/);
  if (igstMatch) {
    nextInvoice.igstRate = parseFloat(igstMatch[1]);
    nextInvoice.manualRoundOffOverride = false;
    nextInvoice.manualTotalOverride = false;
    changes.push(`IGST → ${nextInvoice.igstRate}%`);
  }

  // Target row index (defaults to row 1 / index 0 unless "row N" or "item N" is specified)
  const rowIndexMatch = lower.match(/\b(?:row|item)\s+(\d+)\b/);
  const targetIdx = rowIndexMatch ? parseInt(rowIndexMatch[1], 10) - 1 : 0;

  if (!addRowMatch && !removeRowMatch && targetIdx >= 0 && targetIdx < nextInvoice.items.length) {
    // 12. Qty Kgs
    const qtyKgsMatch = lower.match(/\b(?:qty\s*kgs?|kgs?|weight|quantity)\s*(?:to|is|=|:)?\s*(\d+(?:\.\d+)?)\b/);
    if (qtyKgsMatch) {
      const val = parseFloat(qtyKgsMatch[1]);
      nextInvoice.items[targetIdx] = recalcItem({
        ...nextInvoice.items[targetIdx],
        qtyKgs: val,
      });
      nextInvoice.manualRoundOffOverride = false;
      nextInvoice.manualTotalOverride = false;
      changes.push(`Row ${targetIdx + 1} Qty Kgs → ${val}`);
    }

    // 13. Rate / Kg
    const rateMatch = lower.match(/\b(?:rate(?:\s*\/\s*kg|\s*per\s*kg)?|price)\s*(?:to|is|=|:)?\s*(\d+(?:\.\d+)?)\b/);
    if (rateMatch) {
      const val = parseFloat(rateMatch[1]);
      nextInvoice.items[targetIdx] = recalcItem({
        ...nextInvoice.items[targetIdx],
        ratePerKg: val,
      });
      nextInvoice.manualRoundOffOverride = false;
      nextInvoice.manualTotalOverride = false;
      changes.push(`Row ${targetIdx + 1} Rate/Kg → ₹${val}`);
    }

    // 14. Qty Pcs
    const qtyPcsMatch = raw.match(/\b(?:qty\s*pcs|pcs|bags)\s*(?:to|is|=|:)?\s*([A-Za-z0-9 ]{1,25})/i);
    if (qtyPcsMatch && !/\bqty\s*kgs?\b/i.test(raw)) {
      const val = qtyPcsMatch[1].trim();
      nextInvoice.items[targetIdx] = {
        ...nextInvoice.items[targetIdx],
        qtyPcs: val,
      };
      changes.push(`Row ${targetIdx + 1} Qty Pcs → ${val}`);
    }

    // 15. HSN
    const hsnMatch = lower.match(/\bhsn(?:\s*\/\s*sac)?\s*(?:to|is|=|:)?\s*(\d{4,8})\b/);
    if (hsnMatch) {
      nextInvoice.items[targetIdx] = {
        ...nextInvoice.items[targetIdx],
        hsn: hsnMatch[1],
      };
      changes.push(`Row ${targetIdx + 1} HSN → ${hsnMatch[1]}`);
    }

    // 16. Description
    const descMatch = raw.match(/\b(?:desc|description)\s*(?:to|is|=|:)\s*(.+)$/i);
    if (descMatch) {
      nextInvoice.items[targetIdx] = {
        ...nextInvoice.items[targetIdx],
        description: descMatch[1].trim(),
      };
      changes.push(`Row ${targetIdx + 1} Description updated`);
    }
  }

  if (changes.length > 0 || action) {
    return {
      handled: true,
      patch: nextInvoice,
      action,
      reply: `Done! Updated:\n${changes.map((c) => `• ${c}`).join('\n')}`,
    };
  }

  return {
    handled: false,
    reply:
      'I did not recognize that command offline. Type "help" for supported commands, or add a Gemini API key in the settings icon above for free-form conversational editing.',
  };
}

/**
 * Optional Gemini API fallback when user supplies a Gemini API key.
 */
export async function runGeminiCommand(userPrompt, invoice, companies, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const systemInstruction = `You are an invoice editing assistant for "Efficient Heat Treater".
Given the current invoice JSON and available company names, output ONLY valid JSON with this structure:
{
  "reply": "Short confirmation message",
  "selectCompanyName": null or "exact company name from list",
  "action": null or "save_history" or "download_pdf",
  "updates": {
    "invoiceNo": optional string,
    "invoiceDate": optional string (DD-MM-YYYY),
    "truckNo": optional string,
    "reverseCharge": optional "Yes"|"No",
    "copyType": optional string,
    "cgstRate": optional number,
    "sgstRate": optional number,
    "igstRate": optional number,
    "items": optional full replacement array of {sl, description, hsn, qtyPcs, qtyKgs, ratePerKg, amount}
  }
}
Available companies: ${companies.map((c) => c.name).join(' | ')}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${systemInstruction}\n\nCurrent invoice:\n${JSON.stringify(
                invoice
              )}\n\nUser request: ${userPrompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(text);

  let selectedCompany = null;
  if (parsed.selectCompanyName) {
    selectedCompany = findCompanyMatch(parsed.selectCompanyName, companies);
  }

  let nextInvoice = null;
  if (parsed.updates && typeof parsed.updates === 'object') {
    nextInvoice = JSON.parse(JSON.stringify(invoice));
    const u = parsed.updates;
    if (u.invoiceNo !== undefined) nextInvoice.invoiceNo = u.invoiceNo;
    if (u.invoiceDate !== undefined) nextInvoice.invoiceDate = u.invoiceDate;
    if (u.truckNo !== undefined) nextInvoice.truckNo = u.truckNo;
    if (u.reverseCharge !== undefined) nextInvoice.reverseCharge = u.reverseCharge;
    if (u.copyType !== undefined) nextInvoice.copyType = u.copyType;
    if (u.cgstRate !== undefined) nextInvoice.cgstRate = Number(u.cgstRate) || 0;
    if (u.sgstRate !== undefined) nextInvoice.sgstRate = Number(u.sgstRate) || 0;
    if (u.igstRate !== undefined) nextInvoice.igstRate = Number(u.igstRate) || 0;
    if (Array.isArray(u.items)) {
      nextInvoice.items = u.items.map((item, idx) =>
        recalcItem({
          sl: idx + 1,
          description: item.description || '',
          hsn: item.hsn || '9988',
          qtyPcs: item.qtyPcs || '',
          qtyKgs: Number(item.qtyKgs) || 0,
          ratePerKg: Number(item.ratePerKg) || 0,
          amount: 0,
        })
      );
    }
  }

  return {
    handled: true,
    selectedCompany,
    patch: nextInvoice,
    action: parsed.action || null,
    reply: parsed.reply || 'Updated invoice.',
  };
}
