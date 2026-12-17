import { useState } from 'react';
import type { ViewId } from '../../types';

interface DownloadsViewProps {
  isOnline: boolean;
  canInstall: boolean;
  onTriggerInstall: () => void;
  onNavigate: (view: ViewId) => void;
}

export function DownloadsView({
  isOnline,
  canInstall,
  onTriggerInstall,
  onNavigate,
}: DownloadsViewProps) {
  const [cacheStatusMsg, setCacheStatusMsg] = useState<string>('');

  const handleCheckCache = async () => {
    if (!('caches' in window)) {
      setCacheStatusMsg(
        'Cache Storage is unavailable in this preview context. Serve over HTTP/HTTPS to use offline PWA caching.'
      );
      return;
    }
    try {
      const keys = await caches.keys();
      if (!keys.length) {
        setCacheStatusMsg(
          'No offline cache populated yet. Reload over HTTP/HTTPS or install as a PWA to precache 1BMATS101 assets.'
        );
        return;
      }
      const cache = await caches.open(keys[0]);
      const reqs = await cache.keys();
      setCacheStatusMsg(
        `Verified ${reqs.length} cached files in ${keys[0]} for offline Semester 1 use.`
      );
    } catch {
      setCacheStatusMsg('Could not inspect Cache Storage in this context.');
    }
  };

  return (
    <section id="downloadsView">
      <div className="page-header">
        <div>
          <h2>Downloads &amp; Offline Package</h2>
          <p>Offline availability for VTU CSE Semester 1 (1BMATS101)</p>
        </div>
      </div>

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="course-code-tag">SEMESTER 1 PACKAGE · 1BMATS101</span>
            <h3 style={{ margin: '4px 0 4px', fontSize: '19px' }}>
              Calculus and Linear Algebra (Offline PWA)
            </h3>
            <p className="fb-note" style={{ margin: 0 }}>
              Includes all 17 symbolic and matrix solvers, Modules 1 to 5 formula reference, and
              bundled local OCR engine.
            </p>
          </div>
          <div className="pill">
            {isOnline ? 'Online · Ready for Offline' : 'Offline Mode Active'}
          </div>
        </div>

        <ul className="check-list">
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>17 Step-by-Step Solvers (Modules 1 to 5)</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>1BMATS101 Exam Formula Sheet (Offline)</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Local Tesseract OCR Question Scanner</span>
          </li>
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Local Calculation History Storage</span>
          </li>
        </ul>

        <div className="actions-row">
          {canInstall && (
            <button type="button" className="btn" onClick={onTriggerInstall}>
              Install Offline App
            </button>
          )}
          <button type="button" className="btn alt" onClick={handleCheckCache}>
            Verify Offline Cache
          </button>
          <button type="button" className="btn alt" onClick={() => onNavigate('formulaView')}>
            View Formula Sheet
          </button>
        </div>

        {cacheStatusMsg && (
          <div className="fb-note" style={{ marginTop: '10px' }}>
            {cacheStatusMsg}
          </div>
        )}
      </div>
    </section>
  );
}
