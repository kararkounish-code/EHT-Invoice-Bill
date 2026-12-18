import React, { useEffect, useRef, useState } from 'react';
import { formatPlain2, hasNumericValue, hasRowAmount, round2 } from '../utils/calculations';

const A4_WIDTH_PX = 794; // 210mm @ 96dpi
const A4_MIN_HEIGHT_PX = 1122; // 297mm @ 96dpi

/**
 * Pure A4 Tax Invoice Sheet matching the original printed Excel/PDF layout.
 * Uses explicit hex colors (#000000 / #ffffff) for crisp html2canvas PDF capture.
 */
export const InvoiceSheet = React.forwardRef(function InvoiceSheet({ invoice, totals }, ref) {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  // Keep space for 4 empty rows below a 1-item bill (~170px tbody height) while fitting on one A4 page
  const fillerCount = items.length <= 1 ? 4 : Math.max(0, 5 - items.length);
  const totalDisplayRows = items.length + fillerCount;

  return (
    <div
      ref={ref}
      style={{
        width: `${A4_WIDTH_PX}px`,
        minHeight: `${A4_MIN_HEIGHT_PX}px`,
        backgroundColor: '#ffffff',
        color: '#000000',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: '13px',
        lineHeight: 1.32,
        padding: '18px 22px',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Row Above Box: TAX INVOICE + Italic Copy Type */}
      <div style={{ textAlign: 'center', marginBottom: '8px' }}>
        <div
          style={{
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: '#000000',
          }}
        >
          TAX INVOICE
        </div>
        <div
          style={{
            fontSize: '12.5px',
            fontStyle: 'italic',
            fontWeight: 600,
            color: '#000000',
            marginTop: '2px',
          }}
        >
          {invoice.copyType ||
            'Original for Buyer / Duplicate for Transporter / Triplicate for Supplier'}
        </div>
      </div>

      {/* Main Bordered Invoice Box */}
      <div
        style={{
          border: '1px solid #000000',
          backgroundColor: '#ffffff',
        }}
      >
        {/* 1. Header Section: Logo Cell + Supplier Details */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '124px 1fr',
            borderBottom: '1px solid #000000',
          }}
        >
          {/* Left: High-res Logo inside bordered cell */}
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src="/eht-logo.png"
              alt="Efficient Heat Treater Logo"
              style={{
                width: '94px',
                height: '94px',
                objectFit: 'contain',
              }}
            />
          </div>

          {/* Center/Right: Company Name & Contact */}
          <div
            style={{
              padding: '8px 12px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                fontSize: '23px',
                fontWeight: 800,
                color: '#000000',
                letterSpacing: '0.02em',
                lineHeight: 1.15,
              }}
            >
              EFFICIENT HEAT TREATER
            </div>
            <div
              style={{
                fontSize: '13px',
                fontStyle: 'italic',
                fontWeight: 700,
                color: '#000000',
                marginTop: '2px',
              }}
            >
              Unique in Heat - Treatment
            </div>
            <div
              style={{
                fontSize: '12.5px',
                color: '#000000',
                marginTop: '4px',
              }}
            >
              Specialist in : Hardening &amp; Tempering, Annealing, Normalizing, Stress
              Relieving, Aluminium Heat Treatment
            </div>
            <div style={{ fontSize: '13px', color: '#000000', marginTop: '3px' }}>
              41/9/1, &apos;Q&apos; Road Belgachia, Howrah - 711108.
            </div>
            <div style={{ fontSize: '13px', color: '#000000', marginTop: '2px' }}>
              Mob: 9433442689, 9830006090 / E-mail: kuntal0130@gmail.com
            </div>
          </div>
        </div>

        {/* 2. GSTIN / PAN / Reverse Charge + Invoice No / Date / Truck No */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.15fr 1fr',
            borderBottom: '1px solid #000000',
          }}
        >
          {/* Left Cell */}
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '7px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '4px',
            }}
          >
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#000000' }}>
              GSTIN : 19AUHPK9885E1ZZ
            </div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#000000' }}>
              PAN : AUHPK9885E
            </div>
            <div style={{ fontSize: '13px', color: '#000000', marginTop: '2px' }}>
              GST Payable on Reverse Charge :{' '}
              <strong>{invoice.reverseCharge || 'No'}</strong>
            </div>
          </div>

          {/* Right Cell: Clean bordered grid */}
          <div style={{ display: 'grid', gridTemplateRows: 'repeat(3, 1fr)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '112px 1fr',
                borderBottom: '1px solid #000000',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  padding: '5px 8px',
                  fontWeight: 700,
                  borderRight: '1px solid #000000',
                  height: '100%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                Invoice No :
              </div>
              <div style={{ padding: '5px 8px', fontWeight: 700 }}>
                {invoice.invoiceNo || '-'}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '112px 1fr',
                borderBottom: '1px solid #000000',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  padding: '5px 8px',
                  fontWeight: 700,
                  borderRight: '1px solid #000000',
                  height: '100%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                Invoice Date :
              </div>
              <div style={{ padding: '5px 8px', fontWeight: 600 }}>
                {invoice.invoiceDate || '-'}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '112px 1fr',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  padding: '5px 8px',
                  fontWeight: 700,
                  borderRight: '1px solid #000000',
                  height: '100%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                Truck No :
              </div>
              <div style={{ padding: '5px 8px', fontWeight: 600 }}>
                {invoice.truckNo || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Receiver & Consignee Side-by-Side Boxes */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            borderBottom: '1px solid #000000',
          }}
        >
          {/* Left: Details of Receiver (Billed to) */}
          <div style={{ borderRight: '1px solid #000000', padding: '7px 10px' }}>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'underline',
                marginBottom: '5px',
              }}
            >
              Details of Receiver (Billed to)
            </div>
            <div style={{ fontSize: '13.5px', marginBottom: '3px' }}>
              <strong>Name :</strong>{' '}
              <span style={{ fontWeight: 700 }}>{invoice.billedTo?.name || '-'}</span>
            </div>
            <div style={{ fontSize: '13px', lineHeight: 1.32, minHeight: '34px' }}>
              <strong>Address :</strong> {invoice.billedTo?.address || '-'}
            </div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>
              <strong>State :</strong> {invoice.billedTo?.state || 'WEST BENGAL, Code - 19'}
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
              <strong>GSTIN :</strong> {invoice.billedTo?.gstin || '-'}
            </div>
          </div>

          {/* Right: Details of Consignee (Shipped to) */}
          <div style={{ padding: '7px 10px' }}>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'underline',
                marginBottom: '5px',
              }}
            >
              Details of Consignee (Shipped to)
            </div>
            <div style={{ fontSize: '13.5px', marginBottom: '3px' }}>
              <strong>Name :</strong>{' '}
              <span style={{ fontWeight: 700 }}>{invoice.shippedTo?.name || '-'}</span>
            </div>
            <div style={{ fontSize: '13px', lineHeight: 1.32, minHeight: '34px' }}>
              <strong>Address :</strong> {invoice.shippedTo?.address || '-'}
            </div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>
              <strong>State :</strong> {invoice.shippedTo?.state || 'WEST BENGAL, Code - 19'}
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
              <strong>GSTIN :</strong> {invoice.shippedTo?.gstin || '-'}
            </div>
          </div>
        </div>

        {/* 4. Line Items Table */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px',
            tableLayout: 'fixed',
          }}
        >
          <thead>
            <tr style={{ borderBottom: '1px solid #000000' }}>
              <th
                style={{
                  width: '36px',
                  padding: '6px 4px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'center',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                SL
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'center',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                <div>DESCRIPTION OF SERVICE/GOODS</div>
                <div style={{ fontSize: '12px', fontWeight: 600 }}>(Job work only)</div>
              </th>
              <th
                style={{
                  width: '72px',
                  padding: '6px 4px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'center',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                HSN/SAC
              </th>
              <th
                style={{
                  width: '78px',
                  padding: '6px 4px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'center',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                Qty Pcs
              </th>
              <th
                style={{
                  width: '72px',
                  padding: '6px 5px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'right',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                Qty Kgs
              </th>
              <th
                style={{
                  width: '68px',
                  padding: '6px 5px',
                  borderRight: '1px solid #000000',
                  borderBottom: '1px solid #000000',
                  textAlign: 'right',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                Rate/Kg
              </th>
              <th
                style={{
                  width: '100px',
                  padding: '6px 8px',
                  borderBottom: '1px solid #000000',
                  textAlign: 'right',
                  fontWeight: 700,
                  verticalAlign: 'middle',
                }}
              >
                Amount. Rs.
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const rowReady = hasRowAmount(item);
              const rowAmt = item.manualAmount
                ? Number(item.amount) || 0
                : round2((Number(item.qtyKgs) || 0) * (Number(item.ratePerKg) || 0));
              const isLastRow = idx === totalDisplayRows - 1;
              const bottomBorder = isLastRow ? '1px solid #000000' : 'none';

              return (
                <tr key={idx} style={{ verticalAlign: 'top' }}>
                  <td
                    style={{
                      padding: '6px 4px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      textAlign: 'center',
                      fontWeight: 600,
                    }}
                  >
                    {item.sl || idx + 1}
                  </td>
                  <td
                    style={{
                      padding: '6px 8px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      lineHeight: 1.35,
                      fontWeight: 600,
                    }}
                  >
                    {item.description}
                  </td>
                  <td
                    style={{
                      padding: '6px 4px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      textAlign: 'center',
                    }}
                  >
                    {item.hsn || '9988'}
                  </td>
                  <td
                    style={{
                      padding: '6px 4px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      textAlign: 'center',
                    }}
                  >
                    {item.qtyPcs || ''}
                  </td>
                  <td
                    style={{
                      padding: '6px 5px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      textAlign: 'right',
                    }}
                  >
                    {item.qtyKgs !== '' && item.qtyKgs !== null && item.qtyKgs !== undefined
                      ? item.qtyKgs
                      : ''}
                  </td>
                  <td
                    style={{
                      padding: '6px 5px',
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                      textAlign: 'right',
                    }}
                  >
                    {hasNumericValue(item.ratePerKg) ? formatPlain2(item.ratePerKg) : ''}
                  </td>
                  <td
                    style={{
                      padding: '6px 8px',
                      borderBottom: bottomBorder,
                      textAlign: 'right',
                      fontWeight: 700,
                    }}
                  >
                    {rowReady ? formatPlain2(rowAmt) : ''}
                  </td>
                </tr>
              );
            })}

            {/* Compact blank filler rows with complete bottom closing line on final row */}
            {Array.from({ length: fillerCount }).map((_, fIdx) => {
              const rowNum = items.length + fIdx;
              const isLastRow = rowNum === totalDisplayRows - 1;
              const bottomBorder = isLastRow ? '1px solid #000000' : 'none';
              return (
                <tr key={`filler-${fIdx}`} style={{ height: '26px' }}>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td
                    style={{
                      borderRight: '1px solid #000000',
                      borderBottom: bottomBorder,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td style={{ borderBottom: bottomBorder }}>&nbsp;</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* 5. Note & Totals Section (Directly below table closing line) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.32fr 1fr',
            borderBottom: '1px solid #000000',
          }}
        >
          {/* Left: Exact Section 143(5) CGST Act wording */}
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '8px 10px',
              fontSize: '12px',
              lineHeight: 1.38,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div>
              Pursuant to Section 143 (5) of the CGST Act, 2017, waste generated at our
              premises as job-worker will sold directly by us as registered job worker from
              our place of business on payment of tax. The waste includes all residual and bye
              products generated from the processing and we will responsible for disposal of
              the same and payment of taxes due
            </div>
          </div>

          {/* Right: Taxable Value, CGST, SGST, IGST, Rounded off */}
          <div style={{ fontSize: '13px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
                borderBottom: '1px solid #000000',
              }}
            >
              <span style={{ fontWeight: 700 }}>Taxable Value</span>
              <span style={{ fontWeight: 700 }}>
                {totals.hasCalculated ? formatPlain2(totals.taxableValue) : ''}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
                borderBottom: '1px solid #000000',
              }}
            >
              <span>CGST @ {invoice.cgstRate}%</span>
              <span>{totals.hasCalculated ? formatPlain2(totals.cgstAmount) : ''}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
                borderBottom: '1px solid #000000',
              }}
            >
              <span>SGST @ {invoice.sgstRate}%</span>
              <span>{totals.hasCalculated ? formatPlain2(totals.sgstAmount) : ''}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
                borderBottom: '1px solid #000000',
              }}
            >
              <span>IGST @ {invoice.igstRate}%</span>
              <span>{totals.hasCalculated ? formatPlain2(totals.igstAmount) : ''}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 10px',
              }}
            >
              <span>Rounded off</span>
              <span>{totals.hasCalculated ? formatPlain2(totals.roundOff) : ''}</span>
            </div>
          </div>
        </div>

        {/* Payment Mode + TOTAL INVOICE VALUE Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.32fr 1fr',
            borderBottom: '1px solid #000000',
            fontSize: '13px',
          }}
        >
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '6px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            Payment through Cheque, NEFT or RTGS only
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto auto',
              alignItems: 'center',
              padding: '6px 10px',
              fontWeight: 800,
              fontSize: '13.5px',
              gap: '8px',
            }}
          >
            <span>TOTAL INVOICE VALUE</span>
            <span>Rs.</span>
            <span style={{ textAlign: 'right' }}>
              {totals.hasCalculated ? formatPlain2(totals.totalValue) : ''}
            </span>
          </div>
        </div>

        {/* Full-Width Amount in Words Row */}
        <div
          style={{
            borderBottom: '1px solid #000000',
            padding: '6px 10px',
            fontSize: '13px',
          }}
        >
          <strong>Total Invoice Value (in words):</strong>{' '}
          <span style={{ fontWeight: 700 }}>
            {totals.hasCalculated ? totals.amountInWords : ''}
          </span>
        </div>

        {/* 6. Footer: Full-Width Terms & Conditions Box */}
        <div
          style={{
            borderBottom: '1px solid #000000',
            padding: '6px 10px',
            fontSize: '12px',
            lineHeight: 1.38,
          }}
        >
          Certified that the Particulars given above are true and correct terms and conditions
          of sale and the amount indicated represents the price actually charges and there is
          no flow of additional consideration directly or indirectly from the buyer. If payment
          is not made within due date interest @ 18% per annum will be charged. All disputes
          subject to Howrah jurisdiction only.
        </div>

        {/* Bottom 3-Column Signature & Bank Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1.35fr 1fr',
          }}
        >
          {/* Left Cell: Customer's Seal and Signature */}
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            Customer&apos;s Seal and Signature
          </div>

          {/* Center Cell: Bank Details in larger, bold text */}
          <div
            style={{
              borderRight: '1px solid #000000',
              padding: '9px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '4px',
              fontSize: '14.5px',
              fontWeight: 700,
              lineHeight: 1.42,
            }}
          >
            <div>Our Bank Name: AXIS BANK LTD</div>
            <div>IFSC: UTIB0000391</div>
            <div>Account No: 391010200005647</div>
            <div>Branch: Panchanantala, Howrah</div>
          </div>

          {/* Right Cell: For Efficient Heat Treater + tall stamp/signature gap + Authorised Signatory */}
          <div
            style={{
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'right',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            <div>For : Efficient Heat Treater</div>
            <div style={{ height: '116px' }} />
            <div>Authorised Signatory</div>
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Responsive scaled wrapper for on-screen live preview
 */
export default function InvoicePreview({ invoice, totals }) {
  const containerRef = useRef(null);
  const sheetMeasureRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(A4_MIN_HEIGHT_PX);

  useEffect(() => {
    const el = containerRef.current;
    const sheetEl = sheetMeasureRef.current;
    if (!el) return;

    const updateMetrics = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth > 0) {
        setScale(Math.min(1, availableWidth / A4_WIDTH_PX));
      }
      if (sheetEl) {
        setSheetHeight(Math.max(A4_MIN_HEIGHT_PX, sheetEl.scrollHeight));
      }
    };

    updateMetrics();
    const observer = new ResizeObserver(updateMetrics);
    observer.observe(el);
    if (sheetEl) observer.observe(sheetEl);
    window.addEventListener('resize', updateMetrics);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [invoice, totals]);

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div
        style={{
          width: `${A4_WIDTH_PX * scale}px`,
          height: `${sheetHeight * scale}px`,
          margin: '0 auto',
        }}
      >
        <div
          ref={sheetMeasureRef}
          className="origin-top-left rounded-sm shadow-xl ring-1 ring-slate-300"
          style={{
            width: `${A4_WIDTH_PX}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <InvoiceSheet invoice={invoice} totals={totals} />
        </div>
      </div>
    </div>
  );
}
