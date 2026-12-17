import { createWorker, type Worker } from 'tesseract.js';
import type { FormValues, TopicId } from '../data/vtuData';

let ocrWorker: Worker | null = null;

export function preprocessCanvas(
  sourceImgOrVideo: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  highContrast = true
): HTMLCanvasElement {
  const maxW = 1400;
  const w0 =
    sourceImgOrVideo instanceof HTMLVideoElement
      ? sourceImgOrVideo.videoWidth
      : sourceImgOrVideo instanceof HTMLImageElement
        ? sourceImgOrVideo.naturalWidth || sourceImgOrVideo.width
        : sourceImgOrVideo.width;
  const h0 =
    sourceImgOrVideo instanceof HTMLVideoElement
      ? sourceImgOrVideo.videoHeight
      : sourceImgOrVideo instanceof HTMLImageElement
        ? sourceImgOrVideo.naturalHeight || sourceImgOrVideo.height
        : sourceImgOrVideo.height;

  const scale = w0 > maxW ? maxW / w0 : 1;
  canvas.width = Math.max(1, Math.round(w0 * scale));
  canvas.height = Math.max(1, Math.round(h0 * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(sourceImgOrVideo, 0, 0, canvas.width, canvas.height);

  if (highContrast) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const boosted = g < 145 ? Math.max(0, g * 0.55) : Math.min(255, 195 + (g - 145) * 0.55);
      d[i] = d[i + 1] = d[i + 2] = boosted;
    }
    ctx.putImageData(imgData, 0, 0);
  }
  return canvas;
}

export async function runOCR(
  canvas: HTMLCanvasElement,
  onProgress?: (status: string, pct: number) => void
): Promise<string> {
  if (!ocrWorker) {
    ocrWorker = await createWorker('eng', 1, {
      logger: (m) => {
        if (onProgress && m.status) {
          const pct = Math.round((m.progress || 0) * 100);
          onProgress(`${m.status} (${pct}%)`, pct);
        }
      },
    });
  }
  const res = await ocrWorker.recognize(canvas);
  return res?.data?.text || '';
}

export function normalizeScannedText(raw: string): string {
  return String(raw || '')
    .replace(/[—–−]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/θ/g, 'theta')
    .replace(/φ/g, 'phi')
    .replace(/λ/g, 'lambda')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+\n/g, '\n')
    .trim();
}

export interface ParsedScanResult {
  topic: TopicId;
  text: string;
  fields: FormValues;
}

export function parseScannedQuestion(rawText: string): ParsedScanResult {
  const text = normalizeScannedText(rawText);
  const low = text.toLowerCase();

  let topic: TopicId = 'echelon';
  const fields: FormValues = {};

  if (/rank[\s-]*nullity|kernel|range\s+of\s+t/i.test(low)) {
    topic = 'ranknullity';
  } else if (
    /verify.*linear|whether.*linear\s+transformation|linear\s+transformation|t\s*\([^)]+\)\s*=|standard\s+matrix|composition/i.test(
      low
    )
  ) {
    topic = 'lintrans';
    if (/verify|whether.*linear|is\s+linear/i.test(low)) fields.mode = 'verify';
  } else if (/subspace/i.test(low)) {
    topic = 'subspace';
  } else if (/gram[\s-]*schmidt|orthonormal|orthogonal\s+basis/i.test(low)) {
    topic = 'gram';
  } else if (/linearly\s+(in)?dependent|linear\s+span|linear\s+combination/i.test(low)) {
    topic = 'linind';
  } else if (/coordinate\s+vector|row\s+space|column\s+space|null\s+space|\bbasis\b|\bdimension\b/i.test(low)) {
    topic = 'basis';
    if (/coordinate\s+vector/i.test(low)) fields.mode = 'coord';
  } else if (/eigen|characteristic|diagonaliz|modal\s+matrix/i.test(low)) {
    topic = 'eigen';
  } else if (/gauss[\s-]*(jordan|elimination)|solve.*equation|consistent|traffic\s+flow/i.test(low)) {
    topic = 'linsys';
  } else if (/echelon|\brref\b|\bref\b|\brank\b/i.test(low)) {
    topic = 'echelon';
  } else if (/maxima|minima|saddle|stationary|extreme\s+value/i.test(low)) {
    topic = 'maxima';
  } else if (/taylor|maclaurin|expand.*series/i.test(low)) {
    topic = 'taylor';
  } else if (/jacobian|∂\s*\(\s*u/i.test(low)) {
    topic = 'jacobian';
  } else if (/total\s+derivative|du\/dt|partial\s+deriv/i.test(low)) {
    topic = 'partial';
  } else if (/divergence|solenoidal|irrotational|scalar\s+potential|\bcurl\b/i.test(low)) {
    topic = 'divcurl';
  } else if (/gradient|directional\s+derivative|angle\s+between\s+(two\s+)?surface/i.test(low)) {
    topic = 'grad';
  } else if (/polar|radius\s+vector|r\s*=\s*.*(cos|sin|theta)/i.test(low)) {
    topic = 'polar';
  } else if (/cylindrical|spherical|curvilinear|scale\s+factor/i.test(low)) {
    topic = 'curvilinear';
  } else {
    const eqLines = text.split('\n').filter((l) => /=/.test(l) && /[xyz]/i.test(l));
    if (eqLines.length >= 2) topic = 'linsys';
    else if (/f\s*\(\s*x\s*,\s*y\s*\)\s*=/.test(low)) topic = 'maxima';
  }

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (topic === 'linsys') {
    const eqs = lines.filter((l) => /=/.test(l) && /[a-z]/i.test(l));
    if (eqs.length) fields.equations = eqs.join('\n');
  } else if (topic === 'echelon' || topic === 'eigen' || topic === 'basis') {
    const matLines = lines
      .map((l) => l.replace(/[│|[\]()]/g, ' ').trim())
      .filter((l) => /^(-?\d+(\/\d+)?(\s+|,)+)+-?\d+(\/\d+)?$/.test(l));
    if (matLines.length >= 2) fields.matrix = matLines.join('\n');
  } else if (topic === 'linind' || topic === 'gram') {
    const vecMatches = text.match(/\([^)]+\)/g);
    if (vecMatches && vecMatches.length >= 2) fields.vectors = vecMatches.join('\n');
  } else if (topic === 'lintrans' || topic === 'ranknullity') {
    const mT = text.match(/T\s*\([^)]+\)\s*=\s*\([^)]+\)/i);
    if (mT) fields.formula = mT[0];
  } else if (topic === 'maxima' || topic === 'taylor' || topic === 'partial') {
    const mF = text.match(/(?:f\s*\(\s*x\s*,\s*y\s*\)|z)\s*=\s*([^\n;]+)/i);
    if (mF) fields.f = mF[1].trim();
  } else if (topic === 'grad') {
    const mPhi = text.match(/(?:phi|φ|f)\s*(?:\([^)]+\))?\s*=\s*([^\n;]+)/i);
    if (mPhi) fields.phi1 = mPhi[1].trim();
    const mPt = text.match(/\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)/);
    if (mPt) fields.pt = mPt[0].replace(/[()]/g, '');
  } else if (topic === 'polar') {
    const mR = text.match(/r\s*=\s*([^\n,;]+)/i);
    if (mR) fields.r1 = mR[1].trim();
  }

  return { topic, text, fields };
}
