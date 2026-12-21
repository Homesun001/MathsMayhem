import { useMemo, useState } from 'react';
import { BookOpen, Calculator, ChevronDown, Search, Sparkles, X } from 'lucide-react';
import { getResolvedFormulaCatalog } from '../../data/formulaData';
import { VTU_MODULES, type TopicId } from '../../data/vtuData';
import { fmtEsc } from '../../engine/mathSolvers';
import type { ViewId } from '../../types';
import { MathKatex } from '../MathKatex';

interface SyllabusViewProps {
  onOpenTopicInSolver: (topicId: TopicId) => void;
  onNavigate: (view: ViewId) => void;
}

export function SyllabusView({ onOpenTopicInSolver, onNavigate }: SyllabusViewProps) {
  const [modFilter, setModFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [expandedMods, setExpandedMods] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    VTU_MODULES.forEach((m, idx) => {
      init[m.id] = idx === 0;
    });
    return init;
  });

  const formulaMap = useMemo(() => {
    const map = new Map<TopicId, { latex: string; count: number }>();
    getResolvedFormulaCatalog().forEach((item) => {
      map.set(item.topic.id, {
        latex: item.formulas[0]?.latex ?? '',
        count: item.formulas.length,
      });
    });
    return map;
  }, []);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VTU_MODULES.map((mod, idx) => {
      if (modFilter !== 'all' && mod.id !== modFilter) return null;
      const modMatches = !q || mod.name.toLowerCase().includes(q);
      const topics = mod.topics.filter(
        (t) =>
          modMatches ||
          t.title.toLowerCase().includes(q) ||
          t.short.toLowerCase().includes(q) ||
          t.formula.toLowerCase().includes(q)
      );
      if (!topics.length) return null;
      return {
        ...mod,
        moduleNumber: idx + 1,
        cleanTitle: mod.name.replace(/^Module \d+:\s*/i, ''),
        topics,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [modFilter, query]);

  const totalVisibleTopics = useMemo(
    () => filteredModules.reduce((acc, m) => acc + m.topics.length, 0),
    [filteredModules]
  );

  const isFiltering = Boolean(query.trim() || modFilter !== 'all');

  const toggleModule = (modId: string) => {
    setExpandedMods((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const setAllExpanded = (open: boolean) => {
    const next: Record<string, boolean> = {};
    VTU_MODULES.forEach((m) => {
      next[m.id] = open;
    });
    setExpandedMods(next);
  };

  return (
    <section id="syllabusView" className="syl-root">
      <div className="page-header">
        <div>
          <div className="fr-eyebrow">VTU 2025 SCHEME · 1BMATS101 · 5 MODULES · 17 TOPICS</div>
          <h2>Syllabus: 1BMATS101</h2>
          <p>Calculus and Linear Algebra (CSE Stream · Semester 1)</p>
        </div>
        <div className="fr-header-actions">
          <button type="button" className="btn sm" onClick={() => onNavigate('formulaView')}>
            <BookOpen size={15} />
            Open Formula Sheet
          </button>
          <button type="button" className="btn alt sm" onClick={() => onNavigate('practiceView')}>
            <Sparkles size={14} />
            Practice Centre
          </button>
        </div>
      </div>

      {/* Search & Module Filter Bar */}
      <div className="syl-controls-card">
        <div className="fr-search-row">
          <div className="fr-search-wrap">
            <Search size={16} className="fr-search-ico" />
            <input
              type="text"
              className="fr-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter syllabus topics or formulas (e.g. Jacobian, Eigenvalues, Subspace, Gram-Schmidt)..."
            />
            {query && (
              <button
                type="button"
                className="fr-clear-x"
                aria-label="Clear syllabus search"
                onClick={() => setQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="fr-toolbar-btns">
            <span className="syl-total-pill">{totalVisibleTopics} / 17 topics</span>
            <button
              type="button"
              className="fr-filter-btn"
              onClick={() => setAllExpanded(true)}
            >
              Expand All
            </button>
            <button
              type="button"
              className="fr-filter-btn"
              onClick={() => setAllExpanded(false)}
            >
              Collapse All
            </button>
          </div>
        </div>

        <div className="module-tabs fr-mod-tabs">
          <button
            type="button"
            className={`mod-tab${modFilter === 'all' ? ' on' : ''}`}
            onClick={() => setModFilter('all')}
          >
            All 5 Modules
          </button>
          {VTU_MODULES.map((mod, idx) => {
            const shortTitle = mod.name.split(':')[1].trim().split('(')[0].trim();
            return (
              <button
                type="button"
                key={mod.id}
                className={`mod-tab${modFilter === mod.id ? ' on' : ''}`}
                onClick={() => setModFilter(mod.id)}
              >
                Mod {idx + 1}: {shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Syllabus Modules */}
      {!filteredModules.length ? (
        <div className="panel fr-empty-state">
          <h3>No matching syllabus topics</h3>
          <p>No topics match &ldquo;{query}&rdquo;.</p>
          <button
            type="button"
            className="btn alt sm"
            onClick={() => {
              setQuery('');
              setModFilter('all');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="syllabus-list">
          {filteredModules.map((mod) => {
            const isOpen = isFiltering || Boolean(expandedMods[mod.id]);
            return (
              <div className={`syl-module${isOpen ? ' open' : ''}`} key={mod.id}>
                <button
                  type="button"
                  className="syl-summary"
                  aria-expanded={isOpen}
                  onClick={() => toggleModule(mod.id)}
                >
                  <div className="syl-head-left">
                    <span className="syl-num">{mod.moduleNumber}</span>
                    <div className="syl-head-text">
                      <span className="syl-mod-kicker">MODULE {mod.moduleNumber}</span>
                      <strong>{mod.cleanTitle}</strong>
                      <small>
                        {mod.topics.length} {mod.topics.length === 1 ? 'topic' : 'topics'} in
                        1BMATS101
                      </small>
                    </div>
                  </div>
                  <span className={`syl-chevron${isOpen ? ' open' : ''}`} aria-hidden="true">
                    <ChevronDown size={18} />
                  </span>
                </button>

                {isOpen && (
                  <div className="syl-topics">
                    {mod.topics.map((t, tIdx) => {
                      const fInfo = formulaMap.get(t.id);
                      return (
                        <article className="syl-topic-row" key={t.id}>
                          <div className="syl-topic-main">
                            <div className="syl-topic-head">
                              <span className="syl-topic-code">
                                M{mod.moduleNumber}.{tIdx + 1}
                              </span>
                              <h4>{t.title}</h4>
                              {fInfo && (
                                <span className="fr-count-pill">
                                  {fInfo.count} formulas
                                </span>
                              )}
                            </div>

                            <p
                              className="syl-topic-short"
                              dangerouslySetInnerHTML={{ __html: fmtEsc(t.short) }}
                            />

                            {fInfo?.latex ? (
                              <div className="syl-formula-box">
                                <MathKatex latex={fInfo.latex} displayMode />
                              </div>
                            ) : (
                              <div
                                className="syl-formula-box syl-formula-text"
                                dangerouslySetInnerHTML={{ __html: fmtEsc(t.formula) }}
                              />
                            )}
                          </div>

                          <div className="syl-topic-actions">
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() => onOpenTopicInSolver(t.id)}
                            >
                              <Calculator size={14} />
                              Open in Solver
                            </button>
                            <button
                              type="button"
                              className="btn alt sm"
                              onClick={() => onNavigate('formulaView')}
                            >
                              Formulas
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
