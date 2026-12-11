// ISO/IEC 18004 Byte-mode QR Code Generator (Error Correction Level M, Versions 1-7)
// Pure JavaScript, zero external dependencies.

const VERSION_SPECS_M = [
  null,
  { size: 21, totalData: 16, eccPerBlock: 10, blocks: 1, align: [] },
  { size: 25, totalData: 28, eccPerBlock: 16, blocks: 1, align: [6, 18] },
  { size: 29, totalData: 44, eccPerBlock: 26, blocks: 1, align: [6, 22] },
  { size: 33, totalData: 64, eccPerBlock: 18, blocks: 2, align: [6, 26] },
  { size: 37, totalData: 86, eccPerBlock: 24, blocks: 2, align: [6, 30] },
  { size: 41, totalData: 108, eccPerBlock: 16, blocks: 4, align: [6, 34] },
  { size: 45, totalData: 124, eccPerBlock: 18, blocks: 4, align: [6, 22, 38] },
];

// Format info strings for ECC Level M (00) + mask 0..7 (with BCH & 0x5412 mask)
const FORMAT_INFO_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// Version info strings (18-bit BCH) for Versions >= 7
const VERSION_INFO = {
  7: 0x07c94,
};

// GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, eccLen) {
  const gen = rsGeneratorPoly(eccLen);
  const res = new Uint8Array(data.length + eccLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeDataBits(bytes, versionSpec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode: Byte (0100), Length: 8 bits (for versions 1-9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const totalBits = versionSpec.totalData * 8;
  const termLen = Math.min(4, totalBits - bits.length);
  pushBits(0, termLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
    codewords.push(cw);
  }

  let padToggle = true;
  while (codewords.length < versionSpec.totalData) {
    codewords.push(padToggle ? 0xec : 0x11);
    padToggle = !padToggle;
  }

  return codewords;
}

function interleaveCodewords(dataCodewords, spec) {
  const blockSize = spec.totalData / spec.blocks;
  const dataBlocks = [];
  const eccBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataCodewords.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    eccBlocks.push(rsRemainder(slice, spec.eccPerBlock));
  }

  const finalBytes = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(eccBlocks[b][i]);
  }
  return finalBytes;
}

function buildFunctionGrid(version, spec) {
  const n = spec.size;
  const modules = Array.from({ length: n }, () => new Int8Array(n)); // 0=unset, 1=light, 2=dark
  const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

  const setFunc = (r, c, dark) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      modules[r][c] = dark ? 2 : 1;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setFunc(r, c, dist !== 2 && dist !== 4);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  const pos = spec.align;
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) {
        continue;
      }
      const cr = pos[i];
      const cc = pos[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Dark module
  setFunc(n - 8, 8, true);

  // Reserve format info spots
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) isFunc[8][n - 1 - i] = 1;
  for (let i = 0; i < 7; i++) isFunc[n - 1 - i][8] = 1;

  // Version info for version >= 7
  if (version >= 7 && VERSION_INFO[version]) {
    const vBits = VERSION_INFO[version];
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + n - 11;
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  return { modules, isFunc };
}

function drawCodewordsAndMask(modules, isFunc, codewords, maskIdx) {
  const n = modules.length;
  const mat = modules.map((row) => Int8Array.from(row));

  const maskFn = (r, c) => {
    switch (maskIdx) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let k = 0; k < 2; k++) {
        const c = right - k;
        if (!isFunc[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
          }
          bitIdx++;
          if (maskFn(r, c)) dark = !dark;
          mat[r][c] = dark ? 2 : 1;
        }
      }
    }
    upward = !upward;
  }

  // Write format info
  const fmt = FORMAT_INFO_M[maskIdx];
  for (let i = 0; i <= 5; i++) {
    const bit = ((fmt >>> i) & 1) === 1 ? 2 : 1;
    mat[8][i] = bit;
    mat[n - 1 - i][8] = bit;
  }
  mat[8][7] = ((fmt >>> 6) & 1) === 1 ? 2 : 1;
  mat[n - 7][8] = mat[8][7];
  mat[8][8] = ((fmt >>> 7) & 1) === 1 ? 2 : 1;
  mat[8][n - 8] = mat[8][8];
  mat[7][8] = ((fmt >>> 8) & 1) === 1 ? 2 : 1;
  mat[8][n - 7] = mat[7][8];

  for (let i = 9; i < 15; i++) {
    const bit = ((fmt >>> i) & 1) === 1 ? 2 : 1;
    mat[14 - i][8] = bit;
    mat[8][n - 15 + i] = bit;
  }

  return mat;
}

function penaltyScore(mat) {
  const n = mat.length;
  let penalty = 0;

  // Adjacent same-color runs
  for (let r = 0; r < n; r++) {
    let runColor = mat[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = mat[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = mat[r][c];
      if (mat[r][c + 1] === v && mat[r + 1][c] === v && mat[r + 1][c + 1] === v) {
        penalty += 3;
      }
    }
  }

  return penalty;
}

export function generateQRMatrix(text) {
  const bytes = new TextEncoder().encode(text || "");
  if (bytes.length === 0) {
    throw new Error("Please enter text, URL, or Wi-Fi details to generate a QR code.");
  }

  let chosenVer = -1;
  for (let v = 1; v < VERSION_SPECS_M.length; v++) {
    if (bytes.length <= VERSION_SPECS_M[v].totalData - 2) {
      chosenVer = v;
      break;
    }
  }
  if (chosenVer === -1) {
    throw new Error("Input exceeds 122 bytes for local QR generation. Please shorten the text or URL.");
  }

  const spec = VERSION_SPECS_M[chosenVer];
  const dataCW = encodeDataBits(bytes, spec);
  const fullCW = interleaveCodewords(dataCW, spec);
  const { modules, isFunc } = buildFunctionGrid(chosenVer, spec);

  let bestMat = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const candidate = drawCodewordsAndMask(modules, isFunc, fullCW, m);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMat = candidate;
    }
  }

  return {
    version: chosenVer,
    size: spec.size,
    matrix: bestMat.map((row) => Array.from(row, (v) => v === 2)),
  };
}
