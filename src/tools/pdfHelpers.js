import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from "pdf-lib";

export const SUPPORTED_PDF_TOOLS = [
  "PDF Merger",
  "PDF Splitter",
  "Images to PDF",
  "PDF Compressor",
];

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 100 || idx === 0 ? Math.round(value) : value.toFixed(2)} ${units[idx]}`;
}

export function isPdfFile(file) {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export function isSupportedImageFile(file) {
  const type = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();
  return (
    type === "image/jpeg" ||
    type === "image/jpg" ||
    type === "image/png" ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png")
  );
}

export async function getPdfPageCount(file) {
  const bytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return pdf.getPageCount();
}

/**
 * Parses a comma-separated range string like "1-3, 5, 7-9" into separate
 * output range descriptors with 0-based page indices.
 */
export function parsePageRanges(rangeInput, totalPages) {
  const trimmed = (rangeInput || "").trim();
  if (!trimmed) {
    throw new Error("Please enter at least one page or range (e.g. 1-3, 4-5).");
  }

  const parts = trimmed
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    throw new Error("Please enter valid page ranges.");
  }

  const ranges = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const pageNum = Number(part);
      if (pageNum < 1 || pageNum > totalPages) {
        throw new Error(
          `Page ${pageNum} is out of bounds. This PDF has ${totalPages} page${totalPages === 1 ? "" : "s"}.`
        );
      }
      ranges.push({
        label: `Page ${pageNum}`,
        fileTag: `page-${pageNum}`,
        indices: [pageNum - 1],
      });
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split("-").map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);

      if (start < 1 || end > totalPages) {
        throw new Error(
          `Range "${part}" is out of bounds. Valid pages are 1 to ${totalPages}.`
        );
      }
      if (start > end) {
        throw new Error(
          `Invalid range "${part}": start page must be less than or equal to end page.`
        );
      }

      const indices = [];
      for (let i = start; i <= end; i++) {
        indices.push(i - 1);
      }
      ranges.push({
        label: start === end ? `Page ${start}` : `Pages ${start}-${end}`,
        fileTag: start === end ? `page-${start}` : `pages-${start}-${end}`,
        indices,
      });
    } else {
      throw new Error(
        `Invalid range format "${part}". Use numbers or ranges like "1-3, 5, 6-8".`
      );
    }
  }

  return ranges;
}

export async function mergePDFDocuments(files, onProgress) {
  if (files.length < 2) {
    throw new Error("Please select at least 2 PDF files to merge.");
  }

  const mergedPDF = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(
      Math.round(((i + 0.5) / files.length) * 85),
      `Reading "${file.name}" (${i + 1} of ${files.length})...`
    );

    const bytes = await file.arrayBuffer();
    let pdf;
    try {
      pdf = await PDFDocument.load(bytes);
    } catch {
      throw new Error(
        `Could not read "${file.name}". It may be corrupted or password-protected.`
      );
    }

    const pages = await mergedPDF.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => mergedPDF.addPage(page));
  }

  onProgress?.(92, "Building merged PDF...");
  const resultBytes = await mergedPDF.save({ useObjectStreams: true });
  onProgress?.(100, "Done!");

  return {
    bytes: resultBytes,
    filename: "merged-document.pdf",
    size: resultBytes.byteLength,
    pageCount: mergedPDF.getPageCount(),
  };
}

export async function splitPDFDocument(file, rangeInput, onProgress) {
  if (!file) {
    throw new Error("Please select a PDF file to split.");
  }

  onProgress?.(10, `Loading "${file.name}"...`);
  const bytes = await file.arrayBuffer();

  let sourcePdf;
  try {
    sourcePdf = await PDFDocument.load(bytes);
  } catch {
    throw new Error(
      `Could not read "${file.name}". It may be corrupted or password-protected.`
    );
  }

  const totalPages = sourcePdf.getPageCount();
  if (totalPages === 0) {
    throw new Error("This PDF has no pages.");
  }

  const ranges = parsePageRanges(rangeInput, totalPages);
  const baseName = file.name.replace(/\.pdf$/i, "") || "document";
  const outputs = [];

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];
    onProgress?.(
      Math.round(15 + ((i + 1) / ranges.length) * 80),
      `Creating ${range.label} (${i + 1} of ${ranges.length})...`
    );

    const outPdf = await PDFDocument.create();
    const copiedPages = await outPdf.copyPages(sourcePdf, range.indices);
    copiedPages.forEach((page) => outPdf.addPage(page));

    const outBytes = await outPdf.save({ useObjectStreams: true });
    outputs.push({
      id: `${range.fileTag}-${i}`,
      bytes: outBytes,
      filename: `${baseName}-${range.fileTag}.pdf`,
      label: range.label,
      pageCount: range.indices.length,
      size: outBytes.byteLength,
    });
  }

  onProgress?.(100, "Split complete!");
  return outputs;
}

const PAGE_PRESETS = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

export async function convertImagesToPDF(files, pageSize = "fit", onProgress) {
  if (files.length === 0) {
    throw new Error("Please select at least one JPG or PNG image.");
  }

  const pdf = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(
      Math.round(((i + 0.5) / files.length) * 85),
      `Embedding "${file.name}" (${i + 1} of ${files.length})...`
    );

    const bytes = await file.arrayBuffer();
    const type = (file.type || "").toLowerCase();
    const name = file.name.toLowerCase();

    let image;
    try {
      if (
        type === "image/jpeg" ||
        type === "image/jpg" ||
        name.endsWith(".jpg") ||
        name.endsWith(".jpeg")
      ) {
        image = await pdf.embedJpg(bytes);
      } else if (type === "image/png" || name.endsWith(".png")) {
        image = await pdf.embedPng(bytes);
      } else {
        throw new Error(`Unsupported format for "${file.name}".`);
      }
    } catch {
      throw new Error(
        `Could not embed "${file.name}". Please ensure it is a valid JPG or PNG image.`
      );
    }

    if (pageSize === "fit") {
      const page = pdf.addPage([image.width, image.height]);
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      });
    } else {
      const preset = PAGE_PRESETS[pageSize] || PAGE_PRESETS.a4;
      const isLandscape = image.width > image.height;
      const pageW = isLandscape ? preset.height : preset.width;
      const pageH = isLandscape ? preset.width : preset.height;
      const margin = 24;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const scale = Math.min(maxW / image.width, maxH / image.height, 1);
      const drawW = image.width * scale;
      const drawH = image.height * scale;

      const page = pdf.addPage([pageW, pageH]);
      page.drawImage(image, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  onProgress?.(92, "Saving PDF document...");
  const resultBytes = await pdf.save({ useObjectStreams: true });
  onProgress?.(100, "Done!");

  return {
    bytes: resultBytes,
    filename: "images-to-pdf.pdf",
    size: resultBytes.byteLength,
    pageCount: pdf.getPageCount(),
  };
}

async function deflateBytes(uint8Array) {
  if (typeof CompressionStream === "undefined") {
    return null;
  }
  const stream = new Blob([uint8Array])
    .stream()
    .pipeThrough(new CompressionStream("deflate"));
  const compressedBuffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(compressedBuffer);
}

async function recompressJpegBytes(jpegBytes, quality, maxDimension) {
  const blob = new Blob([jpegBytes], { type: "image/jpeg" });
  const bitmap = await createImageBitmap(blob);

  try {
    let targetW = bitmap.width;
    let targetH = bitmap.height;

    if (maxDimension && (targetW > maxDimension || targetH > maxDimension)) {
      const ratio = Math.min(maxDimension / targetW, maxDimension / targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const outBlob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!outBlob) return null;

    const outBuffer = await outBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(outBuffer),
      width: targetW,
      height: targetH,
    };
  } finally {
    bitmap.close();
  }
}

const COMPRESSION_PROFILES = {
  lossless: {
    recompressImages: false,
    stripMetadata: true,
  },
  balanced: {
    recompressImages: true,
    jpegQuality: 0.72,
    maxDimension: 1600,
    stripMetadata: true,
  },
  strong: {
    recompressImages: true,
    jpegQuality: 0.5,
    maxDimension: 1200,
    stripMetadata: true,
  },
};

export async function compressPDFDocument(file, level = "balanced", onProgress) {
  if (!file) {
    throw new Error("Please select a PDF file to compress.");
  }

  const profile = COMPRESSION_PROFILES[level] || COMPRESSION_PROFILES.balanced;
  onProgress?.(10, `Loading "${file.name}"...`);

  const originalArrayBuffer = await file.arrayBuffer();
  const originalSize = originalArrayBuffer.byteLength;

  let pdf;
  try {
    pdf = await PDFDocument.load(originalArrayBuffer);
  } catch {
    throw new Error(
      `Could not read "${file.name}". It may be corrupted or password-protected.`
    );
  }

  if (profile.stripMetadata) {
    pdf.setTitle("");
    pdf.setAuthor("");
    pdf.setSubject("");
    pdf.setKeywords([]);
    pdf.setCreator("");
    pdf.setProducer("");
  }

  const indirectObjects = pdf.context.enumerateIndirectObjects();
  let imagesRecompressed = 0;
  let streamsDeflated = 0;

  for (let i = 0; i < indirectObjects.length; i++) {
    const [, obj] = indirectObjects[i];
    if (!(obj instanceof PDFRawStream)) continue;

    if (i % 15 === 0) {
      onProgress?.(
        Math.round(15 + (i / indirectObjects.length) * 65),
        "Optimizing PDF streams and embedded images..."
      );
    }

    const dict = obj.dict;
    const subtype = dict.get(PDFName.of("Subtype"));
    const filter = dict.get(PDFName.of("Filter"));

    // 1. Re-compress embedded RGB JPEG images when balanced/strong mode is selected
    if (
      profile.recompressImages &&
      subtype === PDFName.of("Image") &&
      filter === PDFName.of("DCTDecode") &&
      !dict.has(PDFName.of("SMask")) &&
      !dict.has(PDFName.of("Mask")) &&
      !dict.has(PDFName.of("Decode")) &&
      dict.get(PDFName.of("ColorSpace")) === PDFName.of("DeviceRGB") &&
      obj.contents.length > 4096
    ) {
      try {
        const recompressed = await recompressJpegBytes(
          obj.contents,
          profile.jpegQuality,
          profile.maxDimension
        );
        if (recompressed && recompressed.bytes.length < obj.contents.length) {
          obj.contents = recompressed.bytes;
          dict.set(PDFName.of("Width"), PDFNumber.of(recompressed.width));
          dict.set(PDFName.of("Height"), PDFNumber.of(recompressed.height));
          dict.set(PDFName.of("Length"), PDFNumber.of(recompressed.bytes.length));
          imagesRecompressed++;
        }
      } catch {
        // Keep original image stream untouched if browser cannot decode it
      }
      continue;
    }

    // 2. Deflate uncompressed non-image streams using browser CompressionStream
    if (!filter && obj.contents.length > 64) {
      try {
        const deflated = await deflateBytes(obj.contents);
        if (deflated && deflated.length < obj.contents.length) {
          obj.contents = deflated;
          dict.set(PDFName.of("Filter"), PDFName.of("FlateDecode"));
          dict.set(PDFName.of("Length"), PDFNumber.of(deflated.length));
          streamsDeflated++;
        }
      } catch {
        // Keep original stream if deflation fails
      }
    }
  }

  onProgress?.(88, "Rebuilding optimized PDF structure...");
  const compressedBytes = await pdf.save({ useObjectStreams: true });
  const compressedSize = compressedBytes.byteLength;
  const savedBytes = Math.max(0, originalSize - compressedSize);
  const savedPercent =
    originalSize > 0 ? Math.round((savedBytes / originalSize) * 1000) / 10 : 0;
  const wasReduced = compressedSize < originalSize;

  onProgress?.(100, "Done!");

  const baseName = file.name.replace(/\.pdf$/i, "") || "document";
  return {
    bytes: compressedBytes,
    filename: `${baseName}-compressed.pdf`,
    originalSize,
    compressedSize,
    savedBytes,
    savedPercent,
    wasReduced,
    imagesRecompressed,
    streamsDeflated,
  };
}
