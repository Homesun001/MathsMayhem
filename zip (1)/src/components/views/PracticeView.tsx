import { useMemo, useState } from 'react';
import {
  buildMergedTopicValues,
  TOPIC_EXAMPLES,
  VTU_MODULES,
  type FormValues,
  type TopicId,
} from '../../data/vtuData';
import { runSolver, type SolverBlock } from '../../engine/mathSolvers';
import type { ViewId } from '../../types';
import { SolverOutput } from '../SolverOutput';

interface PracticeItem {
  key: string;
  mod: string;
  topicId: TopicId;
  title: string;
  idx: number;
  vals: FormValues;
  summary: string;
}

interface PracticeViewProps {
  onOpenProblemInSolver: (topicId: TopicId, vals: FormValues) => void;
  onNavigate: (view: ViewId) => void;
}

export function PracticeView({ onOpenProblemInSolver, onNavigate }: PracticeViewProps) {
  const [modFilter, setModFilter] = useState<string>('all');
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [solutionBlocks, setSolutionBlocks] = useState<SolverBlock[]>([]);

  const items = useMemo<PracticeItem[]>(() => {
    const out: PracticeItem[] = [];
    VTU_MODULES.forEach((m) => {
      if (modFilter !== 'all' && m.id !== modFilter) return;
      m.topics.forEach((t) => {
        const exs = TOPIC_EXAMPLES[t.id] || [];
        exs.forEach((ex, i) => {
          const summary = Object.entries(ex)
            .filter(([k, v]) => k !== 'mode' && String(v).trim())
            .map(([k, v]) => `${k}: ${String(v).replace(/\n/g, '; ')}`)
            .join(' | ');
          out.push({
            key: `${t.id}-${i}`,
            mod: m.name,
            topicId: t.id,
            title: t.title,
            idx: i + 1,
            vals: ex,
            summary,
          });
        });
      });
    });
    return out;
  }, [modFilter]);

  const activeItem = useMemo(() => {
    return items.find((it) => it.key === selectedKey) || items[0] || null;
  }, [items, selectedKey]);

  const handleFilterChange = (nextMod: string) => {
    setModFilter(nextMod);
    setSelectedKey('');
    setSolutionBlocks([]);
  };

  const handleSelectProblem = (item: PracticeItem) => {
    setSelectedKey(item.key);
    setSolutionBlocks([]);
  };

  const handleShowSolution = () => {
    if (!activeItem) return;
    const merged = buildMergedTopicValues(activeItem.topicId, activeItem.vals);
    const { blocks } = runSolver(activeItem.topicId, merged);
    setSolutionBlocks(blocks);
  };

  return (
    <section id="practiceView">
      <div className="page-header">
        <div>
          <h2>Practice Problems</h2>
          <p>Work through VTU 1BMATS101 examples and verify with step-by-step solutions</p>
        </div>
        <button type="button" className="btn alt sm" onClick={() => onNavigate('formulaView')}>
          Formula Reference
        </button>
      </div>

      <div className="practice-grid">
        <div className="workspace-pane">
          <div className="pane-header">
            <h3>Select Problem</h3>
          </div>
          <label htmlFor="practiceTopicFilter" style={{ marginTop: 0 }}>
            Filter by Module
          </label>
          <select
            id="practiceTopicFilter"
            value={modFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
          >
            <option value="all">All Modules (1BMATS101)</option>
            {VTU_MODULES.map((m) => (
              <option value={m.id} key={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div style={{ marginTop: '12px' }}>
            {items.map((it) => {
              const isOn = activeItem?.key === it.key;
              return (
                <button
                  type="button"
                  key={it.key}
                  className={`practice-q-item${isOn ? ' on' : ''}`}
                  onClick={() => handleSelectProblem(it)}
                >
                  <strong>
                    {it.title} (Ex {it.idx})
                  </strong>
                  <small>{it.summary.slice(0, 72)}</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="workspace-pane">
          <div className="pane-header">
            <h3>Problem Workspace</h3>
            <button
              type="button"
              className="btn alt sm"
              onClick={() => {
                if (!activeItem) return;
                onOpenProblemInSolver(
                  activeItem.topicId,
                  buildMergedTopicValues(activeItem.topicId, activeItem.vals)
                );
              }}
            >
              Open in Solver
            </button>
          </div>

          {activeItem && (
            <div className="formula-box" style={{ marginBottom: 0 }}>
              <div className="fb-title">{activeItem.mod}</div>
              <div style={{ fontWeight: 600, marginBottom: '8px' }}>{activeItem.title}</div>
              <div className="fb-note" style={{ marginTop: 0 }}>
                {Object.entries(activeItem.vals)
                  .filter(([, v]) => String(v).trim() !== '')
                  .map(([k, v]) => (
                    <div key={k}>
                      <b>{k}:</b> <code>{String(v).replace(/\n/g, ' ; ')}</code>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="actions-row" style={{ marginTop: '12px' }}>
            <button type="button" className="btn" onClick={handleShowSolution}>
              Show Step-by-Step Solution
            </button>
            <button type="button" className="btn alt" onClick={() => setSolutionBlocks([])}>
              Hide Solution
            </button>
          </div>

          {solutionBlocks.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <SolverOutput blocks={solutionBlocks} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
