import { useMemo, useState } from "react";

const CALC_META = {
  "Age Calculator": {
    icon: "🎂",
    subtitle: "Calculate your exact age in years, months, days, and next birthday countdown.",
  },
  "Percentage Calculator": {
    icon: "％",
    subtitle: "Solve common percentage calculations quickly and accurately.",
  },
  "EMI Calculator": {
    icon: "💰",
    subtitle: "Calculate monthly loan EMI, total interest, and total payable amount.",
  },
  "GST Calculator": {
    icon: "🧾",
    subtitle: "Calculate GST exclusive or inclusive amounts with CGST & SGST breakdown.",
  },
  "BMI Calculator": {
    icon: "🩺",
    subtitle: "Calculate Body Mass Index (BMI) and health category.",
  },
  "Date Difference Calculator": {
    icon: "📅",
    subtitle: "Find exact days, weeks, and months between two dates.",
  },
  "Unit Converter": {
    icon: "📏",
    subtitle: "Convert length, weight, temperature, and data storage units.",
  },
};

function formatCurrency(num) {
  if (!Number.isFinite(num)) return "0.00";
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function AgeCalcView() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState("2000-01-01");
  const [targetDate, setTargetDate] = useState(todayStr);

  const result = useMemo(() => {
    if (!dob || !targetDate) return null;
    const birth = new Date(dob + "T00:00:00");
    const target = new Date(targetDate + "T00:00:00");
    if (Number.isNaN(birth.getTime()) || Number.isNaN(target.getTime())) return null;
    if (birth > target) return { error: "Date of birth cannot be after target date." };

    let years = target.getFullYear() - birth.getFullYear();
    let months = target.getMonth() - birth.getMonth();
    let days = target.getDate() - birth.getDate();

    if (days < 0) {
      months--;
      const prevMonthDays = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const totalDays = Math.floor((target - birth) / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(totalDays / 7);
    const totalMonths = years * 12 + months;

    let nextBirthday = new Date(target.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBirthday <= target) {
      nextBirthday = new Date(target.getFullYear() + 1, birth.getMonth(), birth.getDate());
    }
    const daysToBirthday = Math.ceil((nextBirthday - target) / (1000 * 60 * 60 * 24));

    return { years, months, days, totalDays, totalWeeks, totalMonths, daysToBirthday };
  }, [dob, targetDate]);

  return (
    <>
      <div className="tool-grid-2">
        <div>
          <label className="tool-sub-label" htmlFor="dob-input">Date of Birth</label>
          <input
            id="dob-input"
            type="date"
            className="pdf-text-input"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
          />
        </div>
        <div>
          <label className="tool-sub-label" htmlFor="target-date-input">Age at Date</label>
          <input
            id="target-date-input"
            type="date"
            className="pdf-text-input"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>
      </div>

      {result?.error && (
        <div className="pdf-alert error" role="alert">
          <span>⚠</span>
          <p>{result.error}</p>
        </div>
      )}

      {result && !result.error && (
        <div className="tool-stats-grid">
          <div><strong>{result.years}</strong><span>Years</span></div>
          <div><strong>{result.months}</strong><span>Months</span></div>
          <div><strong>{result.days}</strong><span>Days</span></div>
          <div><strong>{result.totalMonths}</strong><span>Total Months</span></div>
          <div><strong>{result.totalDays.toLocaleString()}</strong><span>Total Days</span></div>
          <div><strong>{result.daysToBirthday}</strong><span>Days to Next Birthday</span></div>
        </div>
      )}
    </>
  );
}

function PercentageCalcView() {
  const [mode, setMode] = useState("of");
  const [valA, setValA] = useState("20");
  const [valB, setValB] = useState("500");

  const output = useMemo(() => {
    const a = Number(valA);
    const b = Number(valB);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

    if (mode === "of") {
      const res = (a / 100) * b;
      return { label: `${a}% of ${b}`, value: Number(res.toFixed(4)).toString() };
    }
    if (mode === "whatPct") {
      if (b === 0) return { label: "Result", value: "Cannot divide by 0" };
      const res = (a / b) * 100;
      return { label: `${a} is what % of ${b}`, value: `${Number(res.toFixed(4))}%` };
    }
    if (a === 0) return { label: "Result", value: "Cannot calculate % change from 0" };
    const change = ((b - a) / a) * 100;
    const sign = change > 0 ? "+" : "";
    return {
      label: `Change from ${a} to ${b}`,
      value: `${sign}${Number(change.toFixed(4))}%`,
    };
  }, [mode, valA, valB]);

  return (
    <>
      <div className="pdf-segmented">
        {[
          { id: "of", label: "X% of Y" },
          { id: "whatPct", label: "X is what % of Y" },
          { id: "change", label: "% Change (X → Y)" },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            className={mode === m.id ? "active" : ""}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="tool-grid-2">
        <div>
          <label className="tool-sub-label" htmlFor="pct-a">
            {mode === "of" ? "Percentage (X %)" : mode === "whatPct" ? "Value (X)" : "From Value (X)"}
          </label>
          <input
            id="pct-a"
            type="number"
            className="pdf-text-input"
            value={valA}
            onChange={(e) => setValA(e.target.value)}
          />
        </div>
        <div>
          <label className="tool-sub-label" htmlFor="pct-b">
            {mode === "change" ? "To Value (Y)" : "Total Value (Y)"}
          </label>
          <input
            id="pct-b"
            type="number"
            className="pdf-text-input"
            value={valB}
            onChange={(e) => setValB(e.target.value)}
          />
        </div>
      </div>

      {output && (
        <div className="pdf-result-box">
          <div>
            <span>{output.label}</span>
            <strong style={{ fontSize: "24px" }}>{output.value}</strong>
          </div>
        </div>
      )}
    </>
  );
}

function EMICalcView() {
  const [principal, setPrincipal] = useState("500000");
  const [rate, setRate] = useState("8.5");
  const [tenureMonths, setTenureMonths] = useState("60");

  const res = useMemo(() => {
    const P = Number(principal);
    const annualR = Number(rate);
    const N = Number(tenureMonths);
    if (P <= 0 || annualR < 0 || N <= 0) return null;

    const r = annualR / 12 / 100;
    const emi =
      r === 0
        ? P / N
        : (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);
    const totalPayment = emi * N;
    const totalInterest = totalPayment - P;
    return { emi, totalInterest, totalPayment, principal: P };
  }, [principal, rate, tenureMonths]);

  return (
    <>
      <div className="tool-grid-3">
        <div>
          <label className="tool-sub-label" htmlFor="emi-p">Loan Amount</label>
          <input
            id="emi-p"
            type="number"
            min="1"
            className="pdf-text-input"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
          />
        </div>
        <div>
          <label className="tool-sub-label" htmlFor="emi-r">Interest Rate (% p.a.)</label>
          <input
            id="emi-r"
            type="number"
            min="0"
            step="0.1"
            className="pdf-text-input"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </div>
        <div>
          <label className="tool-sub-label" htmlFor="emi-n">Tenure (Months)</label>
          <input
            id="emi-n"
            type="number"
            min="1"
            className="pdf-text-input"
            value={tenureMonths}
            onChange={(e) => setTenureMonths(e.target.value)}
          />
        </div>
      </div>

      {res && (
        <div className="pdf-compress-stats">
          <div>
            <span>Monthly EMI</span>
            <strong className="saved">₹{formatCurrency(res.emi)}</strong>
          </div>
          <div>
            <span>Total Interest</span>
            <strong>₹{formatCurrency(res.totalInterest)}</strong>
          </div>
          <div>
            <span>Total Payment</span>
            <strong>₹{formatCurrency(res.totalPayment)}</strong>
          </div>
        </div>
      )}
    </>
  );
}

function GSTCalcView() {
  const [amount, setAmount] = useState("1000");
  const [gstRate, setGstRate] = useState(18);
  const [mode, setMode] = useState("exclusive");

  const res = useMemo(() => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 0) return null;

    if (mode === "exclusive") {
      const gst = (amt * gstRate) / 100;
      const total = amt + gst;
      return { base: amt, gst, cgst: gst / 2, sgst: gst / 2, total };
    }
    const base = amt / (1 + gstRate / 100);
    const gst = amt - base;
    return { base, gst, cgst: gst / 2, sgst: gst / 2, total: amt };
  }, [amount, gstRate, mode]);

  return (
    <>
      <div className="pdf-segmented">
        <button
          type="button"
          className={mode === "exclusive" ? "active" : ""}
          onClick={() => setMode("exclusive")}
        >
          Add GST (Exclusive)
        </button>
        <button
          type="button"
          className={mode === "inclusive" ? "active" : ""}
          onClick={() => setMode("inclusive")}
        >
          Remove GST (Inclusive)
        </button>
      </div>

      <div className="tool-grid-2">
        <div>
          <label className="tool-sub-label" htmlFor="gst-amt">Amount</label>
          <input
            id="gst-amt"
            type="number"
            min="0"
            className="pdf-text-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div>
          <label className="tool-sub-label">GST Slab</label>
          <div className="pdf-preset-btns">
            {[5, 12, 18, 28].map((slab) => (
              <button
                key={slab}
                type="button"
                className={`pdf-chip-btn ${gstRate === slab ? "active-chip" : ""}`}
                onClick={() => setGstRate(slab)}
              >
                {slab}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {res && (
        <div className="pdf-compress-stats">
          <div>
            <span>Base Amount</span>
            <strong>₹{formatCurrency(res.base)}</strong>
          </div>
          <div>
            <span>Total GST ({gstRate}%)</span>
            <strong>₹{formatCurrency(res.gst)}</strong>
          </div>
          <div>
            <span>Final Amount</span>
            <strong className="saved">₹{formatCurrency(res.total)}</strong>
          </div>
        </div>
      )}
    </>
  );
}

function BMICalcView() {
  const [weight, setWeight] = useState("68");
  const [heightCm, setHeightCm] = useState("172");

  const bmiRes = useMemo(() => {
    const w = Number(weight);
    const h = Number(heightCm) / 100;
    if (w <= 0 || h <= 0) return null;
    const bmi = w / (h * h);
    const cat =
      bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
    return { bmi: bmi.toFixed(1), cat };
  }, [weight, heightCm]);

  return (
    <>
      <div className="tool-grid-2">
        <div>
          <label className="tool-sub-label">Weight (kg)</label>
          <input type="number" className="pdf-text-input" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </div>
        <div>
          <label className="tool-sub-label">Height (cm)</label>
          <input type="number" className="pdf-text-input" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
        </div>
      </div>
      {bmiRes && (
        <div className="pdf-compress-stats">
          <div><span>Your BMI</span><strong className="saved">{bmiRes.bmi}</strong></div>
          <div><span>Category</span><strong>{bmiRes.cat}</strong></div>
          <div><span>Healthy Range</span><strong>18.5 – 24.9</strong></div>
        </div>
      )}
    </>
  );
}

function DateDiffView() {
  const [start, setStart] = useState("2026-01-01");
  const [end, setEnd] = useState("2026-12-11");

  const diff = useMemo(() => {
    const d1 = new Date(start + "T00:00:00");
    const d2 = new Date(end + "T00:00:00");
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
    const ms = Math.abs(d2 - d1);
    const days = Math.round(ms / (1000 * 60 * 60 * 24));
    const weeks = (days / 7).toFixed(1);
    const months = (days / 30.4375).toFixed(1);
    return { days, weeks, months };
  }, [start, end]);

  return (
    <>
      <div className="tool-grid-2">
        <div><label className="tool-sub-label">Start Date</label><input type="date" className="pdf-text-input" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div><label className="tool-sub-label">End Date</label><input type="date" className="pdf-text-input" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
      </div>
      {diff && (
        <div className="tool-stats-grid">
          <div><strong>{diff.days.toLocaleString()}</strong><span>Days</span></div>
          <div><strong>{diff.weeks}</strong><span>Weeks</span></div>
          <div><strong>{diff.months}</strong><span>Approx. Months</span></div>
        </div>
      )}
    </>
  );
}

const UNIT_GROUPS = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254 },
  Weight: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.02834952 },
  Storage: { MB: 1, KB: 1 / 1024, GB: 1024, TB: 1048576, B: 1 / 1048576 },
};

function UnitConverterView() {
  const [group, setGroup] = useState("Length");
  const units = Object.keys(UNIT_GROUPS[group]);
  const [fromUnit, setFromUnit] = useState("km");
  const [toUnit, setToUnit] = useState("mi");
  const [value, setValue] = useState("10");

  const converted = useMemo(() => {
    const v = Number(value);
    const map = UNIT_GROUPS[group];
    const f = map[fromUnit] ? fromUnit : units[0];
    const t = map[toUnit] ? toUnit : units[1] || units[0];
    if (!Number.isFinite(v)) return "";
    const inBase = v * map[f];
    const out = inBase / map[t];
    return Number(out.toFixed(6)).toString();
  }, [group, fromUnit, toUnit, value, units]);

  return (
    <>
      <div className="pdf-segmented">
        {Object.keys(UNIT_GROUPS).map((g) => (
          <button
            key={g}
            type="button"
            className={group === g ? "active" : ""}
            onClick={() => {
              const nextUnits = Object.keys(UNIT_GROUPS[g]);
              setGroup(g);
              setFromUnit(nextUnits[0]);
              setToUnit(nextUnits[1] || nextUnits[0]);
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="tool-grid-3">
        <div>
          <label className="tool-sub-label">Value</label>
          <input type="number" className="pdf-text-input" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <div>
          <label className="tool-sub-label">From</label>
          <select className="pdf-text-input" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="tool-sub-label">To</label>
          <select className="pdf-text-input" value={toUnit} onChange={(e) => setToUnit(e.target.value)}>
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      </div>
      <div className="pdf-result-box">
        <div>
          <span>Converted Value</span>
          <strong style={{ fontSize: 22 }}>{converted} {toUnit}</strong>
        </div>
      </div>
    </>
  );
}

export default function CalculatorTools({ toolName, onBack }) {
  const meta = CALC_META[toolName] || CALC_META["Age Calculator"];

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">{meta.icon}</div>
          <div>
            <h1>{toolName}</h1>
            <p>{meta.subtitle}</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Age Calculator" && <AgeCalcView />}
          {toolName === "Percentage Calculator" && <PercentageCalcView />}
          {toolName === "EMI Calculator" && <EMICalcView />}
          {toolName === "GST Calculator" && <GSTCalcView />}
          {toolName === "BMI Calculator" && <BMICalcView />}
          {toolName === "Date Difference Calculator" && <DateDiffView />}
          {toolName === "Unit Converter" && <UnitConverterView />}
        </section>
      </div>
    </main>
  );
}
