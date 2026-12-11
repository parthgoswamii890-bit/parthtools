import { useMemo, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function formatINR(num) {
  if (!Number.isFinite(num)) return "0.00";
  return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const LETTER_TYPES = [
  "Offer Letter Generator",
  "Appointment Letter Generator",
  "Experience Letter Generator",
  "Relieving Letter Generator",
];

const EMAIL_TEMPLATES = {
  "Leave Request": (ctx) =>
    `Subject: Leave Application — ${ctx.empName}\n\nDear Manager,\n\nI would like to request leave from ${ctx.dateFrom} to ${ctx.dateTo} due to personal commitments. I will ensure my tasks are handed over smoothly before my leave.\n\nThank you for your consideration.\n\nBest regards,\n${ctx.empName}`,
  "Payment Reminder": (ctx) =>
    `Subject: Friendly Payment Reminder — Invoice Due\n\nDear ${ctx.recipient},\n\nThis is a gentle reminder regarding the pending invoice payment from ${ctx.company}. Please let us know once processed or if you need any details.\n\nWarm regards,\n${ctx.empName}\n${ctx.company}`,
  "Interview Invitation": (ctx) =>
    `Subject: Interview Invitation for ${ctx.role} — ${ctx.company}\n\nDear ${ctx.recipient},\n\nThank you for applying for the ${ctx.role} position at ${ctx.company}. We would like to invite you for an interview on ${ctx.dateFrom}. Please confirm your availability.\n\nBest regards,\nHR Team, ${ctx.company}`,
  "Resignation Letter": (ctx) =>
    `Subject: Resignation — ${ctx.empName} (${ctx.role})\n\nDear Manager,\n\nPlease accept this email as formal notification of my resignation from the role of ${ctx.role} at ${ctx.company}. My last working day will be ${ctx.dateTo}. I am grateful for the opportunities and will ensure a smooth transition.\n\nSincerely,\n${ctx.empName}`,
};

export default function HRPayrollTools({ toolName, onBack }) {
  // Shared HR / Salary state
  const [company, setCompany] = useState("PARTH TECH SOLUTIONS PVT. LTD.");
  const [empName, setEmpName] = useState("Aarav Patel");
  const [empId, setEmpId] = useState("EMP-104");
  const [role, setRole] = useState("Software Engineer");
  const [monthYear, setMonthYear] = useState("December 2026");

  // Salary Slip & Payroll
  const [basic, setBasic] = useState("30000");
  const [hra, setHra] = useState("12000");
  const [allowances, setAllowances] = useState("8000");
  const [pfDed, setPfDed] = useState("3600");
  const [ptDed, setPtDed] = useState("200");
  const [ctcAnnual, setCtcAnnual] = useState("720000");

  // PF / ESIC
  const [basicDa, setBasicDa] = useState("25000");
  const [grossMonthly, setGrossMonthly] = useState("18000");

  // Leave & Attendance
  const [totalWorkDays, setTotalWorkDays] = useState("26");
  const [presentDays, setPresentDays] = useState("23");
  const [paidLeaves, setPaidLeaves] = useState("2");
  const [monthlyBasePay, setMonthlyBasePay] = useState("45000");

  // Attendance Sheet / Roster
  const [rosterNames, setRosterNames] = useState("Aarav Patel\nPriya Sharma\nRohan Verma\nNeha Joshi");
  const [rosterDays, setRosterDays] = useState(15);

  // Letter & Email fields
  const [dateFrom, setDateFrom] = useState("2026-12-15");
  const [dateTo, setDateTo] = useState("2026-12-17");
  const [emailType, setEmailType] = useState("Leave Request");
  const [copied, setCopied] = useState(false);

  const slipTotals = useMemo(() => {
    const b = Number(basic) || 0;
    const h = Number(hra) || 0;
    const a = Number(allowances) || 0;
    const pf = Number(pfDed) || 0;
    const pt = Number(ptDed) || 0;
    const gross = b + h + a;
    const ded = pf + pt;
    return { gross, ded, net: Math.max(0, gross - ded) };
  }, [basic, hra, allowances, pfDed, ptDed]);

  const payrollRes = useMemo(() => {
    const monthlyCtc = (Number(ctcAnnual) || 0) / 12;
    const estBasic = monthlyCtc * 0.45;
    const empPf = Math.min(1800, estBasic * 0.12);
    const pt = monthlyCtc > 12000 ? 200 : 0;
    const inHand = Math.max(0, monthlyCtc - empPf * 2 - pt);
    return { monthlyCtc, estBasic, empPf, pt, inHand };
  }, [ctcAnnual]);

  const pfRes = useMemo(() => {
    const b = Number(basicDa) || 0;
    const empShare = b * 0.12;
    const epsShare = Math.min(15000, b) * 0.0833;
    const erEpfShare = empShare - epsShare;
    return { empShare, epsShare, erEpfShare, totalMonthly: empShare * 2 };
  }, [basicDa]);

  const esicRes = useMemo(() => {
    const g = Number(grossMonthly) || 0;
    const eligible = g > 0 && g <= 21000;
    const emp = eligible ? Math.ceil(g * 0.0075) : 0;
    const er = eligible ? Math.ceil(g * 0.0325) : 0;
    return { eligible, emp, er, total: emp + er };
  }, [grossMonthly]);

  const attRes = useMemo(() => {
    const tot = Math.max(1, Number(totalWorkDays) || 1);
    const pres = Math.max(0, Number(presentDays) || 0);
    const paidL = Math.max(0, Number(paidLeaves) || 0);
    const payableDays = Math.min(tot, pres + paidL);
    const lopDays = Math.max(0, tot - payableDays);
    const pct = Math.min(100, (payableDays / tot) * 100);
    const prorated = ((Number(monthlyBasePay) || 0) / tot) * payableDays;
    return { payableDays, lopDays, pct: pct.toFixed(1), prorated };
  }, [totalWorkDays, presentDays, paidLeaves, monthlyBasePay]);

  const letterBody = useMemo(() => {
    if (toolName === "Offer Letter Generator") {
      return `Date: ${dateFrom}\n\nTo,\n${empName}\n\nSubject: Job Offer for the position of ${role}\n\nDear ${empName},\n\nWe are pleased to offer you the full-time role of ${role} at ${company}, starting ${dateFrom}. Your annual compensation (CTC) will be INR ${formatINR(Number(ctcAnnual))}.\n\nPlease sign and return a copy of this offer letter to confirm your acceptance.\n\nSincerely,\nHR Department\n${company}`;
    }
    if (toolName === "Appointment Letter Generator") {
      return `Date: ${dateFrom}\n\nAPPOINTMENT LETTER\n\nDear ${empName} (${empId}),\n\nFollowing your acceptance of our offer, we are delighted to confirm your appointment as ${role} at ${company}, effective ${dateFrom}. You will be governed by standard company policies and a 30-day notice period.\n\nWelcome aboard!\n\nAuthorized Signatory\n${company}`;
    }
    if (toolName === "Experience Letter Generator") {
      return `Date: ${dateTo}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${empName} (Employee ID: ${empId}) worked with ${company} as ${role} from ${dateFrom} to ${dateTo}. During their tenure, their conduct and performance were commendable.\n\nWe wish them every success in future endeavors.\n\nHR Manager\n${company}`;
    }
    return `Date: ${dateTo}\n\nRELIEVING LETTER\n\nDear ${empName} (${empId}),\n\nThis is to confirm that your resignation from the post of ${role} at ${company} has been accepted, and you are relieved from your duties effective end of day ${dateTo}. All company assets and handover responsibilities have been cleared.\n\nBest wishes,\nHR Department\n${company}`;
  }, [toolName, company, empName, empId, role, ctcAnnual, dateFrom, dateTo]);

  const rosterData = useMemo(() => {
    const names = rosterNames.split(/\r?\n/).map((n) => n.trim()).filter(Boolean);
    const days = Array.from({ length: Math.min(31, Math.max(5, Number(rosterDays))) }, (_, i) => i + 1);
    const shifts = ["Morning", "Evening", "Night", "OFF"];
    return { names, days, shifts };
  }, [rosterNames, rosterDays]);

  const downloadSalarySlipPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText(company, { x: 48, y: 780, size: 18, font: bold, color: rgb(0.24, 0.27, 0.85) });
    page.drawText(`SALARY SLIP — ${monthYear.toUpperCase()}`, { x: 48, y: 754, size: 13, font: bold });
    page.drawText(`Employee: ${empName} (${empId})   |   Designation: ${role}`, { x: 48, y: 726, size: 11, font: reg });

    const lines = [
      ["EARNINGS", "AMOUNT (INR)"],
      ["Basic Salary", formatINR(Number(basic))],
      ["House Rent Allowance (HRA)", formatINR(Number(hra))],
      ["Other Allowances", formatINR(Number(allowances))],
      ["Gross Earnings", formatINR(slipTotals.gross)],
      ["", ""],
      ["DEDUCTIONS", "AMOUNT (INR)"],
      ["Provident Fund (PF)", formatINR(Number(pfDed))],
      ["Professional Tax (PT)", formatINR(Number(ptDed))],
      ["Total Deductions", formatINR(slipTotals.ded)],
      ["", ""],
      ["NET TAKE-HOME SALARY", `INR ${formatINR(slipTotals.net)}`],
    ];

    let y = 680;
    for (const [k, v] of lines) {
      if (k) {
        const isHead = k.includes("EARNINGS") || k.includes("DEDUCTIONS") || k.includes("NET");
        page.drawText(k, { x: 48, y, size: 11, font: isHead ? bold : reg });
        page.drawText(v, { x: 410, y, size: 11, font: isHead ? bold : reg });
      }
      y -= 24;
    }

    const bytes = await doc.save();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), `salary-slip-${empId}.pdf`);
  };

  const downloadLetterPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText(company, { x: 48, y: 780, size: 17, font: bold, color: rgb(0.24, 0.27, 0.85) });
    let y = 735;
    for (const para of letterBody.split("\n")) {
      const words = para.split(" ");
      let line = "";
      for (const w of words) {
        if ((line + " " + w).length > 78) {
          page.drawText(line.trim(), { x: 48, y, size: 11, font: reg });
          y -= 18;
          line = w;
        } else {
          line += " " + w;
        }
      }
      if (line.trim()) {
        page.drawText(line.trim(), { x: 48, y, size: 11, font: reg });
      }
      y -= 18;
    }
    const bytes = await doc.save();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), `${toolName.toLowerCase().replace(/\s+/g, "-")}.pdf`);
  };

  const downloadRosterCsv = () => {
    const isShift = toolName === "Shift Roster Generator";
    const header = ["Employee", ...rosterData.days.map((d) => `Day ${d}`)];
    const rows = rosterData.names.map((name, rIdx) => [
      name,
      ...rosterData.days.map((_, dIdx) =>
        isShift ? rosterData.shifts[(rIdx + dIdx) % rosterData.shifts.length] : (dIdx + 1) % 7 === 0 ? "OFF" : "P"
      ),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\r\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), isShift ? "shift-roster.csv" : "attendance-sheet.csv");
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">👔</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR HR &amp; PAYROLL DATA STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Salary Slip Generator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Company Name</label><input className="pdf-text-input" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
                <div><label className="tool-sub-label">Employee Name</label><input className="pdf-text-input" value={empName} onChange={(e) => setEmpName(e.target.value)} /></div>
                <div><label className="tool-sub-label">Month / Year</label><input className="pdf-text-input" value={monthYear} onChange={(e) => setMonthYear(e.target.value)} /></div>
                <div><label className="tool-sub-label">Basic (₹)</label><input type="number" className="pdf-text-input" value={basic} onChange={(e) => setBasic(e.target.value)} /></div>
                <div><label className="tool-sub-label">HRA (₹)</label><input type="number" className="pdf-text-input" value={hra} onChange={(e) => setHra(e.target.value)} /></div>
                <div><label className="tool-sub-label">Allowances (₹)</label><input type="number" className="pdf-text-input" value={allowances} onChange={(e) => setAllowances(e.target.value)} /></div>
                <div><label className="tool-sub-label">PF Deduction (₹)</label><input type="number" className="pdf-text-input" value={pfDed} onChange={(e) => setPfDed(e.target.value)} /></div>
                <div><label className="tool-sub-label">Prof. Tax (₹)</label><input type="number" className="pdf-text-input" value={ptDed} onChange={(e) => setPtDed(e.target.value)} /></div>
                <div><label className="tool-sub-label">Employee ID</label><input className="pdf-text-input" value={empId} onChange={(e) => setEmpId(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Gross Earnings</span><strong>₹{formatINR(slipTotals.gross)}</strong></div>
                <div><span>Total Deductions</span><strong>₹{formatINR(slipTotals.ded)}</strong></div>
                <div><span>Net Salary</span><strong className="saved">₹{formatINR(slipTotals.net)}</strong></div>
              </div>
              <button type="button" className="pdf-download-btn" onClick={downloadSalarySlipPdf}>⬇ Download Salary Slip PDF</button>
            </>
          )}

          {(toolName === "Monthly Salary Calculator" || toolName === "Payroll Calculator") && (
            <>
              <div>
                <label className="tool-sub-label">Annual CTC (₹)</label>
                <input type="number" className="pdf-text-input" value={ctcAnnual} onChange={(e) => setCtcAnnual(e.target.value)} />
              </div>
              <div className="pdf-compress-stats">
                <div><span>Monthly CTC</span><strong>₹{formatINR(payrollRes.monthlyCtc)}</strong></div>
                <div><span>Est. EPF + PT</span><strong>₹{formatINR(payrollRes.empPf + payrollRes.pt)}</strong></div>
                <div><span>Est. Monthly In-Hand</span><strong className="saved">₹{formatINR(payrollRes.inHand)}</strong></div>
              </div>
            </>
          )}

          {toolName === "PF Calculator" && (
            <>
              <div>
                <label className="tool-sub-label">Monthly Basic + DA (₹)</label>
                <input type="number" className="pdf-text-input" value={basicDa} onChange={(e) => setBasicDa(e.target.value)} />
              </div>
              <div className="pdf-compress-stats">
                <div><span>Employee EPF (12%)</span><strong>₹{formatINR(pfRes.empShare)}</strong></div>
                <div><span>Employer EPS (8.33%)</span><strong>₹{formatINR(pfRes.epsShare)}</strong></div>
                <div><span>Total Monthly PF</span><strong className="saved">₹{formatINR(pfRes.totalMonthly)}</strong></div>
              </div>
            </>
          )}

          {toolName === "ESIC Calculator" && (
            <>
              <div>
                <label className="tool-sub-label">Monthly Gross Wages (₹)</label>
                <input type="number" className="pdf-text-input" value={grossMonthly} onChange={(e) => setGrossMonthly(e.target.value)} />
              </div>
              <div className={`pdf-alert ${esicRes.eligible ? "success" : "info"}`}>
                <span>{esicRes.eligible ? "✓" : "ℹ"}</span>
                <p>{esicRes.eligible ? "Eligible for ESIC (Gross ≤ ₹21,000)." : "Gross wages exceed ₹21,000 ESIC statutory ceiling."}</p>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Employee (0.75%)</span><strong>₹{formatINR(esicRes.emp)}</strong></div>
                <div><span>Employer (3.25%)</span><strong>₹{formatINR(esicRes.er)}</strong></div>
                <div><span>Total Monthly ESIC</span><strong className="saved">₹{formatINR(esicRes.total)}</strong></div>
              </div>
            </>
          )}

          {(toolName === "Attendance Calculator" || toolName === "Leave Calculator") && (
            <>
              <div className="tool-grid-2">
                <div><label className="tool-sub-label">Total Working Days</label><input type="number" className="pdf-text-input" value={totalWorkDays} onChange={(e) => setTotalWorkDays(e.target.value)} /></div>
                <div><label className="tool-sub-label">Days Present</label><input type="number" className="pdf-text-input" value={presentDays} onChange={(e) => setPresentDays(e.target.value)} /></div>
                <div><label className="tool-sub-label">Paid Leaves</label><input type="number" className="pdf-text-input" value={paidLeaves} onChange={(e) => setPaidLeaves(e.target.value)} /></div>
                <div><label className="tool-sub-label">Monthly Salary (₹)</label><input type="number" className="pdf-text-input" value={monthlyBasePay} onChange={(e) => setMonthlyBasePay(e.target.value)} /></div>
              </div>
              <div className="pdf-compress-stats">
                <div><span>Payable Days</span><strong>{attRes.payableDays} / {totalWorkDays}</strong></div>
                <div><span>Attendance %</span><strong>{attRes.pct}%</strong></div>
                <div><span>Prorated Pay</span><strong className="saved">₹{formatINR(attRes.prorated)}</strong></div>
              </div>
            </>
          )}

          {(toolName === "Attendance Sheet Generator" || toolName === "Shift Roster Generator") && (
            <>
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">Employee Names (one per line)</label>
                  <textarea className="tool-textarea" rows={4} value={rosterNames} onChange={(e) => setRosterNames(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Days to Generate ({rosterDays})</label>
                  <input type="range" min="7" max="31" value={rosterDays} onChange={(e) => setRosterDays(Number(e.target.value))} className="tool-range" />
                </div>
              </div>
              <div className="tool-table-wrap">
                <table className="tool-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      {rosterData.days.slice(0, 10).map((d) => <th key={d}>D{d}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {rosterData.names.map((n, rIdx) => (
                      <tr key={rIdx}>
                        <td>{n}</td>
                        {rosterData.days.slice(0, 10).map((_, dIdx) => (
                          <td key={dIdx}>
                            {toolName === "Shift Roster Generator"
                              ? rosterData.shifts[(rIdx + dIdx) % rosterData.shifts.length][0]
                              : (dIdx + 1) % 7 === 0 ? "OFF" : "P"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" className="pdf-download-btn" onClick={downloadRosterCsv}>⬇ Download Full CSV Sheet</button>
            </>
          )}

          {LETTER_TYPES.includes(toolName) && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Company</label><input className="pdf-text-input" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
                <div><label className="tool-sub-label">Employee / Candidate</label><input className="pdf-text-input" value={empName} onChange={(e) => setEmpName(e.target.value)} /></div>
                <div><label className="tool-sub-label">Role / Designation</label><input className="pdf-text-input" value={role} onChange={(e) => setRole(e.target.value)} /></div>
                <div><label className="tool-sub-label">Start / Offer Date</label><input type="date" className="pdf-text-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
                <div><label className="tool-sub-label">End / Relieving Date</label><input type="date" className="pdf-text-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
                <div><label className="tool-sub-label">Employee ID</label><input className="pdf-text-input" value={empId} onChange={(e) => setEmpId(e.target.value)} /></div>
              </div>
              <textarea className="tool-textarea" rows={10} readOnly value={letterBody} />
              <div className="tool-btn-wrap">
                <button type="button" className="pdf-download-btn" onClick={downloadLetterPdf}>⬇ Download Letter PDF</button>
                <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(letterBody)}>Copy Letter Text</button>
              </div>
            </>
          )}

          {toolName === "Professional Email Generator" && (
            <>
              <div className="pdf-preset-btns">
                {Object.keys(EMAIL_TEMPLATES).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`pdf-chip-btn ${emailType === k ? "active-chip" : ""}`}
                    onClick={() => setEmailType(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Your Name</label><input className="pdf-text-input" value={empName} onChange={(e) => setEmpName(e.target.value)} /></div>
                <div><label className="tool-sub-label">Company</label><input className="pdf-text-input" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
                <div><label className="tool-sub-label">Role / Subject</label><input className="pdf-text-input" value={role} onChange={(e) => setRole(e.target.value)} /></div>
              </div>
              <textarea
                className="tool-textarea"
                rows={9}
                readOnly
                value={EMAIL_TEMPLATES[emailType]({ empName, company, role, recipient: "Sir/Madam", dateFrom, dateTo })}
              />
              <button
                type="button"
                className="pdf-action"
                onClick={() => {
                  navigator.clipboard.writeText(EMAIL_TEMPLATES[emailType]({ empName, company, role, recipient: "Sir/Madam", dateFrom, dateTo }));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? "✓ Copied Email!" : "Copy Email Template"}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
