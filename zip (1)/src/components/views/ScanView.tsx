import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildMergedTopicValues,
  findTopicMeta,
  type FormValues,
  type TopicId,
} from '../../data/vtuData';
import {
  normalizeScannedText,
  parseScannedQuestion,
  preprocessCanvas,
  runOCR,
} from '../../engine/scanner';
import type { ViewId } from '../../types';

interface ScanViewProps {
  onLoadScannedIntoSolver: (topicId: TopicId, fields: FormValues, topicTitle: string) => void;
  onNavigate: (view: ViewId) => void;
}

export function ScanView({ onLoadScannedIntoSolver, onNavigate }: ScanViewProps) {
  const [highContrast, setHighContrast] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [hasCanvasImage, setHasCanvasImage] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('Initializing offline OCR...');
  const [ocrPct, setOcrPct] = useState(0);
  const [scannedText, setScannedText] = useState('');
  const [scanNotice, setScanNotice] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const processSource = async (
    source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
  ) => {
    const cv = canvasRef.current;
    if (!cv) return;
    preprocessCanvas(source, cv, highContrast);
    setHasCanvasImage(true);
    setShowProgress(true);
    setOcrPct(0);
    setOcrStatus('Initializing offline OCR...');
    setScanNotice('');

    try {
      const raw = await runOCR(cv, (status, pct) => {
        setOcrStatus(status);
        setOcrPct(pct);
      });
      setScannedText(normalizeScannedText(raw));
      setOcrStatus(
        'Scan complete! Review/edit text below, then click "Detect Topic & Load into Solver".'
      );
      setOcrPct(100);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setOcrStatus('OCR Notice: ' + msg);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      void processSource(img);
      URL.revokeObjectURL(objUrl);
    };
    img.onerror = () => {
      setScanNotice('Could not read the selected image file.');
      URL.revokeObjectURL(objUrl);
    };
    img.src = objUrl;
  };

  const handleStartCamera = async () => {
    setScanNotice('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScanNotice('Camera API unavailable in this browser or context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setScanNotice('Camera access error: ' + msg);
    }
  };

  const handleCaptureFrame = () => {
    const vid = videoRef.current;
    if (!vid) return;
    void processSource(vid);
    stopCamera();
  };

  const handleReRunOCR = () => {
    const cv = canvasRef.current;
    if (!cv || !hasCanvasImage) return;
    void processSource(cv);
  };

  const handleParseAndLoad = () => {
    const raw = scannedText.trim();
    if (!raw) {
      setScanNotice('Take a photo, upload an image, or paste a question first.');
      return;
    }
    const parsed = parseScannedQuestion(raw);
    const meta = findTopicMeta(parsed.topic);
    const merged = buildMergedTopicValues(parsed.topic, parsed.fields);
    onLoadScannedIntoSolver(parsed.topic, merged, meta ? meta.topic.title : parsed.topic);
  };

  return (
    <section id="scanView">
      <div className="page-header">
        <div>
          <h2>Scan Question (Offline OCR)</h2>
          <p>Take a photo, upload a question screenshot, or paste question text locally on your device</p>
        </div>
        <button type="button" className="btn alt sm" onClick={() => onNavigate('solverView')}>
          Back to Solvers
        </button>
      </div>

      <div className="panel">
        <div className="actions-row" style={{ marginTop: 0 }}>
          <label className="btn" style={{ margin: 0, cursor: 'pointer' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Take Photo / Upload Image
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hide"
              onChange={handleFileChange}
            />
          </label>
          <button type="button" className="btn alt" onClick={handleStartCamera}>
            Open Live Camera
          </button>
          {cameraActive && (
            <>
              <button type="button" className="btn alt" onClick={handleCaptureFrame}>
                Capture Frame
              </button>
              <button type="button" className="btn alt" onClick={stopCamera}>
                Close Camera
              </button>
            </>
          )}
        </div>

        <div style={{ marginTop: '14px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0 }}>
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              style={{ width: 'auto' }}
            />
            <span>High-Contrast Math Filter (improves printed/handwritten scan clarity)</span>
          </label>
        </div>

        <video
          ref={videoRef}
          className={cameraActive ? '' : 'hide'}
          playsInline
          muted
          style={{ marginTop: '12px' }}
        />

        <canvas
          ref={canvasRef}
          className={hasCanvasImage ? '' : 'hide'}
          style={{ marginTop: '12px' }}
        />

        {showProgress && (
          <div style={{ marginTop: '12px' }}>
            <div className="fb-note">{ocrStatus}</div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${ocrPct}%` }} />
            </div>
          </div>
        )}

        <label htmlFor="scannedText">Recognized / Pasted Question Text (editable before solving)</label>
        <textarea
          id="scannedText"
          rows={5}
          value={scannedText}
          onChange={(e) => setScannedText(e.target.value)}
          placeholder={'Example: Find the eigenvalues and eigenvectors of matrix\n1 1 3\n1 5 1\n3 1 1'}
        />

        <div className="actions-row">
          <button type="button" className="btn" onClick={handleParseAndLoad}>
            Detect Topic &amp; Load into Solver
          </button>
          <button
            type="button"
            className="btn alt"
            disabled={!hasCanvasImage}
            onClick={handleReRunOCR}
          >
            Re-run OCR on Image
          </button>
        </div>

        {scanNotice && (
          <div className="fb-note" style={{ marginTop: '10px' }}>
            {scanNotice}
          </div>
        )}
      </div>
    </section>
  );
}
