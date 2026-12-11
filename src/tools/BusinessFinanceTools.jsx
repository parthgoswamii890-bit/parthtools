import { useEffect, useMemo, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function formatINR(num) {
  if (!Number.isFinite(num)) return "0.00";
  return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function triggerPdf(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// India New Tax Regime (FY 2025-26 / 2026-27 simplified slabs with Rs 75,000 std deduction)
function calcNewRegimeTax(gross) {
  const taxable = Math.max(0, gross - 75000);
  if (taxable <= 1200000) return 0; // Section 87A rebate up to 12L taxable
  const slabs = [
    [400000, 0],
    [800000, 0.05],
    [1200000, 0.1],
    [1600000, 0.15],
    [2000000, 0.2],
    [2400000, 0.25],
    [Infinity, 0.3],
  ];
  let tax = 0;
  let prev = 0;
  for (const [limit, rate] of slabs) {
    if (taxable > prev) {
      tax += (Math.min(taxable, limit) - prev) * rate;
      prev = limit;
    }
  }
  return tax * 1.04; // 4% cess
}

function calcOldRegimeTax(gross, ded80C, ded80D) {
  const taxable = Math.max(0, gross - 50000 - Math.min(150000, ded80C) - Math.min(75000, ded80D));
  if (taxable <= 500000) return 0;
  let tax = 0;
  if (taxable > 250000) tax += (Math.min(taxable, 500000) - 250000) * 0.05;
  if (taxable > 500000) tax += (Math.min(taxable, 1000000) - 500000) * 0.2;
  if (taxable > 1000000) tax += (taxable - 1000000) * 0.3;
  return tax * 1.04;
}

export default function BusinessFinanceTools({ toolName, onBack }) {
  // Discount
  const [origPrice, setOrigPrice] = useState("2500");
  const [discPct, setDiscPct] = useState("20");
  const [extraTax, setExtraTax] = useState("0");

  // SIP
  const [sipMonthly, setSipMonthly] = useState("5000");
  const [sipRate, setSipRate] = useState("12");
  const [sipYears, setSipYears] = useState("10");

  // Compound Interest
  const [ciPrincipal, setCiPrincipal] = useState("100000");
  const [ciRate, setCiRate] = useState("8");
  const [ciYears, setCiYears] = useState("5");
  const [ciFreq, setCiFreq] = useState(4);

  // Income Tax
  const [annualIncome, setAnnualIncome] = useState("1400000");
  const [ded80C, setDed80C] = useState("150000");
  const [ded80D, setDed80D] = useState("25000");

  // Profit & Loss
  const [revenue, setRevenue] = useState("125000");
  const [cogs, setCogs] = useState("55000");
  const [opex, setOpex] = useState("30000");

  // Expense Tracker (localStorage with clear button)
  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem("parth_tools_expenses");
      return saved ? JSON.parse(saved) : [
        { id: 1, title: "Office Internet", category: "Utilities", amount: 999, date: "2026-12-01" },
        { id: 2, title: "Printer Paper & Stationery", category: "Office", amount: 650, date: "2026-12-05" },
      ];
    } catch {
      return [];
    }
  });
  const [expTitle, setExpTitle] = useState("");
  const [expCat, setExpCat] = useState("Office");
  const [expAmt, setExpAmt] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("parth_tools_expenses", JSON.stringify(expenses));
    } catch {
      // ignore storage quota errors
    }
  }, [expenses]);

  // Commercial Doc Generator (GST Invoice / Quotation / Purchase Order / Receipt)
  const isBizDoc = [
    "GST Invoice Generator",
    "Quotation Generator",
    "Purchase Order Generator",
    "Receipt Generator",
  ].includes(toolName);

  const [docFrom, setDocFrom] = useState("PARTH ENTERPRISES (GSTIN: 24ABCDE1234F1Z5)");
  const [docTo, setDocTo] = useState("Shree Tech Solutions");
  const [docNum, setDocNum] = useState("DOC-2026-101");
  const [docGstPct, setDocGstPct] = useState(18);
  const [docItems, setDocItems] = useState([
    { desc: "Software Consulting Services", qty: 1, price: 15000 },
    { desc: "Annual Cloud Maintenance", qty: 1, price: 5000 },
  ]);

  const docTotals = useMemo(() => {
    const subtotal = docItems.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
    const gst = toolName === "Receipt Generator" ? 0 : (subtotal * (Number(docGstPct) || 0)) / 100;
    return { subtotal, gst, cgst: gst / 2, sgst: gst / 2, total: subtotal + gst };
  }, [docItems, docGstPct, toolName]);

  const downloadBizDocPdf = async () => {
    const labelMap = {
      "GST Invoice Generator": "TAX INVOICE",
      "Quotation Generator": "QUOTATION",
      "Purchase Order Generator": "PURCHASE ORDER",
      "Receipt Generator": "PAYMENT RECEIPT",
    };
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText(labelMap[toolName] || "DOCUMENT", { x: 48, y: 780, size: 24, font: bold, color: rgb(0.25, 0.28, 0.85) });
    page.drawText(`Number: ${docNum}`, { x: 48, y: 752, size: 11, font: reg });
    page.drawText(`From: ${docFrom}`, { x: 48, y: 726, size: 11, font: bold });
    page.drawText(`To: ${docTo}`, { x: 48, y: 706, size: 11, font: reg });

    let y = 660;
    page.drawText("Description", { x: 48, y, size: 11, font: bold });
    page.drawText("Qty", { x: 350, y, size: 11, font: bold });
    page.drawText("Rate", { x: 410, y, size: 11, font: bold });
    page.drawText("Amount", { x: 485, y, size: 11, font: bold });
    y -= 18;

    for (const item of docItems) {
      const amt = (Number(item.qty) || 0) * (Number(item.price) || 0);
      page.drawText(String(item.desc).slice(0, 44), { x: 48, y, size: 10, font: reg });
      page.drawText(String(item.qty), { x: 350, y, size: 10, font: reg });
      page.drawText(String(item.price), { x: 410, y, size: 10, font: reg });
      page.drawText(amt.toFixed(2), { x: 485, y, size: 10, font: reg });
      y -= 20;
    }

    y -= 18;
    page.drawText(`Subtotal: INR ${docTotals.subtotal.toFixed(2)}`, { x: 365, y, size: 11, font: reg });
    if (toolName !== "Receipt Generator") {
      y -= 18;
      page.drawText(`CGST (${docGstPct / 2}%): INR ${docTotals.cgst.toFixed(2)}`, { x: 365, y, size: 10, font: reg });
      y -= 16;
      page.drawText(`SGST (${docGstPct / 2}%): INR ${docTotals.sgst.toFixed(2)}`, { x: 365, y, size: 10, font: reg });
    }
    y -= 22;
    page.drawText(`Grand Total: INR ${docTotals.total.toFixed(2)}`, { x: 365, y, size: 13, font: bold, color: rgb(0.25, 0.28, 0.85) });

    const bytes = await doc.save();
    triggerPdf(bytes, `${docNum || "document"}.pdf`);
  };

  const discRes = useMemo(() => {
    const p = Number(origPrice) || 0;
    const d = Number(discPct) || 0;
    const t = Number(extraTax) || 0;
    const saved = (p * d) / 100;
    const afterDisc = p - saved;
    const final = afterDisc + (afterDisc * t) / 100;
    return { saved, afterDisc, final };
  }, [origPrice, discPct, extraTax]);

  const sipRes = useMemo(() => {
    const P = Number(sipMonthly) || 0;
    const r = (Number(sipRate) || 0) / 12 / 100;
    const n = (Number(sipYears) || 0) * 12;
    const invested = P * n;
    const total = r === 0 ? invested : P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    return { invested, returns: Math.max(0, total - invested), total };
  }, [sipMonthly, sipRate, sipYears]);

  const ciRes = useMemo(() => {
    const P = Number(ciPrincipal) || 0;
    const r = (Number(ciRate) || 0) / 100;
    const t = Number(ciYears) || 0;
    const n = Number(ciFreq) || 1;
    const total = P * Math.pow(1 + r / n, n * t);
    return { interest: Math.max(0, total - P), total };
  }, [ciPrincipal, ciRate, ciYears, ciFreq]);

  const taxRes = useMemo(() => {
    const inc = Number(annualIncome) || 0;
    const c = Number(ded80C) || 0;
    const d = Number(ded80D) || 0;
    const newTax = calcNewRegimeTax(inc);
    const oldTax = calcOldRegimeTax(inc, c, d);
    return {
      newTax,
      oldTax,
      better: newTax <= oldTax ? "New Regime" : "Old Regime",
      diff: Math.abs(newTax - oldTax),
    };
  }, [annualIncome, ded80C, ded80D]);

  const pnlRes = useMemo(() => {
    const rev = Number(revenue) || 0;
    const c = Number(cogs) || 0;
    const o = Number(opex) || 0;
    const gross = rev - c;
    const net = gross - o;
    const margin = rev > 0 ? ((net / rev) * 100).toFixed(2) : "0.00";
    return { gross, net, margin };
  }, [revenue, cogs, opex]);

  const totalExpense = useMemo(
    () => expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [expenses]
  );

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">💼</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR DATA STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Discount Calculator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Original Price</label><input type="number" className="pdf-text-input" value={origPrice} onChange={(e) => setOrigPrice(e.target.value)} /></div>
                <div><label className="tool-sub-label">Discount (%)</label><input type="number" className="pdf-text-input" value={discPct} onChange={(e) => setDiscPct(e.target.value)} /></div>
                <div><label className="tool-sub-label">Tax (%)</label><input type="number" className="pdf-text-input" value={extraTax} onChange={(e) => setExtraTax(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>You Save</span><strong className="saved">₹{formatINR(discRes.saved)}</strong></div>
                <div><span>After Discount</span><strong>₹{formatINR(discRes.afterDisc)}</strong></div>
                <div><span>Final Payable</span><strong>₹{formatINR(discRes.final)}</strong></div>
              </div>
            </>
          )}

          {toolName === "SIP Calculator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Monthly SIP (₹)</label><input type="number" className="pdf-text-input" value={sipMonthly} onChange={(e) => setSipMonthly(e.target.value)} /></div>
                <div><label className="tool-sub-label">Expected Return (% p.a.)</label><input type="number" step="0.5" className="pdf-text-input" value={sipRate} onChange={(e) => setSipRate(e.target.value)} /></div>
                <div><label className="tool-sub-label">Time Period (Years)</label><input type="number" className="pdf-text-input" value={sipYears} onChange={(e) => setSipYears(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Invested</span><strong>₹{formatINR(sipRes.invested)}</strong></div>
                <div><span>Est. Returns</span><strong className="saved">₹{formatINR(sipRes.returns)}</strong></div>
                <div><span>Total Value</span><strong>₹{formatINR(sipRes.total)}</strong></div>
              </div>
            </>
          )}

          {toolName === "Compound Interest Calculator" && (
            <>
              <div className="tool-grid-2">
                <div><label className="tool-sub-label">Principal (₹)</label><input type="number" className="pdf-text-input" value={ciPrincipal} onChange={(e) => setCiPrincipal(e.target.value)} /></div>
                <div><label className="tool-sub-label">Annual Rate (%)</label><input type="number" step="0.1" className="pdf-text-input" value={ciRate} onChange={(e) => setCiRate(e.target.value)} /></div>
                <div><label className="tool-sub-label">Years</label><input type="number" className="pdf-text-input" value={ciYears} onChange={(e) => setCiYears(e.target.value)} /></div>
                <div>
                  <label className="tool-sub-label">Compounding</label>
                  <select className="pdf-text-input" value={ciFreq} onChange={(e) => setCiFreq(Number(e.target.value))}>
                    <option value={1}>Yearly (1×)</option>
                    <option value={4}>Quarterly (4×)</option>
                    <option value={12}>Monthly (12×)</option>
                  </select>
                </div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Principal</span><strong>₹{formatINR(Number(ciPrincipal))}</strong></div>
                <div><span>Interest Earned</span><strong className="saved">₹{formatINR(ciRes.interest)}</strong></div>
                <div><span>Maturity Value</span><strong>₹{formatINR(ciRes.total)}</strong></div>
              </div>
            </>
          )}

          {toolName === "Income Tax Calculator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Annual Gross Income (₹)</label><input type="number" className="pdf-text-input" value={annualIncome} onChange={(e) => setAnnualIncome(e.target.value)} /></div>
                <div><label className="tool-sub-label">80C Deductions (Old, max 1.5L)</label><input type="number" className="pdf-text-input" value={ded80C} onChange={(e) => setDed80C(e.target.value)} /></div>
                <div><label className="tool-sub-label">80D Health (Old, max 75k)</label><input type="number" className="pdf-text-input" value={ded80D} onChange={(e) => setDed80D(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>New Regime Tax</span><strong className="saved">₹{formatINR(taxRes.newTax)}</strong></div>
                <div><span>Old Regime Tax</span><strong>₹{formatINR(taxRes.oldTax)}</strong></div>
                <div><span>Recommended</span><strong>{taxRes.better}</strong></div>
              </div>
              <small className="pdf-field-hint">Includes ₹75,000 standard deduction (New Regime) / ₹50,000 (Old Regime) + 4% cess. Educational estimate only.</small>
            </>
          )}

          {toolName === "Profit & Loss Calculator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Total Revenue (₹)</label><input type="number" className="pdf-text-input" value={revenue} onChange={(e) => setRevenue(e.target.value)} /></div>
                <div><label className="tool-sub-label">Cost of Goods (₹)</label><input type="number" className="pdf-text-input" value={cogs} onChange={(e) => setCogs(e.target.value)} /></div>
                <div><label className="tool-sub-label">Operating Expenses (₹)</label><input type="number" className="pdf-text-input" value={opex} onChange={(e) => setOpex(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Gross Profit</span><strong>₹{formatINR(pnlRes.gross)}</strong></div>
                <div><span>Net Profit / Loss</span><strong className={pnlRes.net >= 0 ? "saved" : ""}>₹{formatINR(pnlRes.net)}</strong></div>
                <div><span>Net Margin</span><strong>{pnlRes.margin}%</strong></div>
              </div>
            </>
          )}

          {toolName === "Expense Tracker" && (
            <>
              <div className="tool-grid-3">
                <input className="pdf-text-input" placeholder="Expense title" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
                <select className="pdf-text-input" value={expCat} onChange={(e) => setExpCat(e.target.value)}>
                  <option>Office</option><option>Utilities</option><option>Travel</option><option>Salary</option><option>Other</option>
                </select>
                <div className="tool-action-row">
                  <input type="number" className="pdf-text-input" placeholder="Amount ₹" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} />
                  <button
                    type="button"
                    className="pdf-chip-btn active-chip"
                    onClick={() => {
                      if (!expTitle.trim() || !expAmt) return;
                      setExpenses((p) => [...p, { id: Date.now(), title: expTitle.trim(), category: expCat, amount: Number(expAmt), date: new Date().toISOString().slice(0, 10) }]);
                      setExpTitle("");
                      setExpAmt("");
                    }}
                  >
                    + Add
                  </button>
                </div>
              </div>
              <div className="pdf-result-box">
                <div><span>Total Recorded Expenses ({expenses.length} items)</span><strong>₹{formatINR(totalExpense)}</strong></div>
                <button type="button" className="pdf-clear-btn" onClick={() => setExpenses([])}>Clear Local Storage</button>
              </div>
              {expenses.length > 0 && (
                <div className="tool-table-wrap">
                  <table className="tool-table">
                    <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Amount</th><th></th></tr></thead>
                    <tbody>
                      {expenses.map((ex) => (
                        <tr key={ex.id}>
                          <td>{ex.date}</td><td>{ex.title}</td><td>{ex.category}</td><td>₹{formatINR(ex.amount)}</td>
                          <td><button type="button" className="pdf-clear-btn" onClick={() => setExpenses((p) => p.filter((x) => x.id !== ex.id))}>✕</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {isBizDoc && (
            <>
              <div className="pdf-options-box">
                <div className="tool-grid-3">
                  <div><label className="tool-sub-label">From / Company</label><input className="pdf-text-input" value={docFrom} onChange={(e) => setDocFrom(e.target.value)} /></div>
                  <div><label className="tool-sub-label">Client / Party</label><input className="pdf-text-input" value={docTo} onChange={(e) => setDocTo(e.target.value)} /></div>
                  <div><label className="tool-sub-label">Doc # / GST %</label><div className="tool-grid-2"><input className="pdf-text-input" value={docNum} onChange={(e) => setDocNum(e.target.value)} /><input type="number" className="pdf-text-input" value={docGstPct} onChange={(e) => setDocGstPct(Number(e.target.value))} /></div></div>
                </div>
                {docItems.map((it, idx) => (
                  <div className="tool-grid-3" key={idx}>
                    <input className="pdf-text-input" value={it.desc} onChange={(e) => setDocItems((p) => p.map((x, i) => i === idx ? { ...x, desc: e.target.value } : x))} />
                    <input type="number" className="pdf-text-input" value={it.qty} onChange={(e) => setDocItems((p) => p.map((x, i) => i === idx ? { ...x, qty: e.target.value } : x))} />
                    <input type="number" className="pdf-text-input" value={it.price} onChange={(e) => setDocItems((p) => p.map((x, i) => i === idx ? { ...x, price: e.target.value } : x))} />
                  </div>
                ))}
                <button type="button" className="pdf-chip-btn" onClick={() => setDocItems((p) => [...p, { desc: "New Item", qty: 1, price: 1000 }])}>+ Add Row</button>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Subtotal</span><strong>₹{formatINR(docTotals.subtotal)}</strong></div>
                <div><span>GST ({docGstPct}%)</span><strong>₹{formatINR(docTotals.gst)}</strong></div>
                <div><span>Grand Total</span><strong className="saved">₹{formatINR(docTotals.total)}</strong></div>
              </div>
              <button type="button" className="pdf-download-btn" onClick={downloadBizDocPdf}>⬇ Download {toolName} PDF</button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
