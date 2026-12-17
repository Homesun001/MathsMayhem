import { useState } from 'react';
import { VTU_FORMULA_CARDS } from '../../data/vtuData';
import { fmtEsc } from '../../engine/mathSolvers';
import type { ViewId } from '../../types';

interface FormulaViewProps {
  onNavigate: (view: ViewId) => void;
}

export function FormulaView({ onNavigate }: FormulaViewProps) {
  const [query, setQuery] = useState('');
  const low = query.trim().toLowerCase();

  return (
    <section id="formulaView">
      <div className="page-header">
        <div>
          <h2>VTU 1BMATS101 Formula Sheet</h2>
          <p>Quick reference for all 5 modules of Calculus &amp; Linear Algebra (2025 Scheme)</p>
        </div>
        <button type="button" className="btn alt sm" onClick={() => onNavigate('syllabusView')}>
          Back to Syllabus
        </button>
      </div>

      <div className="panel">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter formulas (e.g. Jacobian, Rank, Gram-Schmidt, Curl...)"
        />
      </div>

      <div className="ab">
        {VTU_FORMULA_CARDS.map((card) => {
          const items = card.items.filter(
            ([k, v]) =>
              !low ||
              k.toLowerCase().includes(low) ||
              v.toLowerCase().includes(low) ||
              card.mod.toLowerCase().includes(low)
          );
          if (!items.length) return null;
          return (
            <div className="card" key={card.mod}>
              <h3>{card.mod}</h3>
              <ul>
                {items.map(([k, v]) => (
                  <li key={k}>
                    <b>{k}:</b> <code dangerouslySetInnerHTML={{ __html: fmtEsc(v) }} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
