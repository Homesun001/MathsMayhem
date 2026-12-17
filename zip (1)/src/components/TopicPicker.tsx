import { useEffect, useMemo, useRef, useState } from 'react';
import {
  findTopicMeta,
  type ModuleInfo,
  type TopicId,
  type TopicMeta,
} from '../data/vtuData';
import { fmtEsc } from '../engine/mathSolvers';

interface TopicPickerProps {
  modules: ModuleInfo[];
  activeTopic: TopicId;
  onSelectTopic: (topicId: TopicId) => void;
}

export function TopicPicker({ modules, activeTopic, onSelectTopic }: TopicPickerProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [kbIdx, setKbIdx] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const currentMeta = findTopicMeta(activeTopic);

  const filteredModules = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((m) => ({
        ...m,
        topics: m.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.short.toLowerCase().includes(q) ||
            t.formula.toLowerCase().includes(q) ||
            m.name.toLowerCase().includes(q)
        ),
      }))
      .filter((m) => m.topics.length > 0);
  }, [modules, filter]);

  const flatTopics = useMemo<TopicMeta[]>(
    () => filteredModules.flatMap((m) => m.topics),
    [filteredModules]
  );

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setFilter('');
        setKbIdx(-1);
        requestAnimationFrame(() => {
          searchRef.current?.focus();
        });
      }
      return next;
    });
  };

  const handleSelect = (topicId: TopicId) => {
    onSelectTopic(topicId);
    setOpen(false);
    setFilter('');
    setKbIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggle();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!flatTopics.length) return;
      const next = kbIdx < flatTopics.length - 1 ? kbIdx + 1 : 0;
      setKbIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!flatTopics.length) return;
      const next = kbIdx > 0 ? kbIdx - 1 : flatTopics.length - 1;
      setKbIdx(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      const target = kbIdx >= 0 ? flatTopics[kbIdx] : flatTopics[0];
      if (target) {
        e.preventDefault();
        handleSelect(target.id);
      }
    }
  };

  const modNum = currentMeta ? currentMeta.mod.id.replace('m', 'Mod ') : 'Mod';

  let runningFlatIdx = 0;

  return (
    <div className="tp-root" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        id="topicSelect"
        className={`tp-trigger${open ? ' open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
      >
        <span className="tp-mod-badge">{modNum}</span>
        <span className="tp-trigger-title">
          {currentMeta ? currentMeta.topic.title : 'Select a topic'}
        </span>
        <span className={`tp-chevron-box${open ? ' open' : ''}`} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {open && (
        <div className="tp-menu" role="listbox" aria-label="1BMATS101 Topics">
          <div className="tp-search-bar">
            <svg
              className="tp-search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              className="tp-search-input"
              placeholder="Search topic or formula..."
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setKbIdx(-1);
              }}
            />
            {filter ? (
              <button
                type="button"
                className="tp-clear-btn"
                aria-label="Clear filter"
                onClick={() => {
                  setFilter('');
                  setKbIdx(-1);
                  searchRef.current?.focus();
                }}
              >
                Clear
              </button>
            ) : (
              <span className="tp-total-badge">{flatTopics.length} topics</span>
            )}
          </div>

          <div className="tp-list">
            {!filteredModules.length ? (
              <div className="tp-empty">
                No topics match &ldquo;{filter}&rdquo;.
              </div>
            ) : (
              filteredModules.map((mod) => {
                const modShort = mod.id.replace('m', 'M');
                return (
                  <div className="tp-group" key={mod.id}>
                    <div className="tp-group-label">{mod.name}</div>
                    {mod.topics.map((t) => {
                      const thisIdx = runningFlatIdx++;
                      const isSelected = t.id === activeTopic;
                      const isKbActive = thisIdx === kbIdx;
                      return (
                        <button
                          type="button"
                          key={t.id}
                          ref={(el) => {
                            optionRefs.current[thisIdx] = el;
                          }}
                          role="option"
                          aria-selected={isSelected}
                          className={`tp-option${isSelected ? ' selected' : ''}${isKbActive ? ' kb-active' : ''}`}
                          onClick={() => handleSelect(t.id)}
                        >
                          <span className="tp-option-indicator" aria-hidden="true">
                            {isSelected ? (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : (
                              <span className="tp-option-dot" />
                            )}
                          </span>
                          <span className="tp-option-text">
                            <span className="tp-option-title">{t.title}</span>
                            <span
                              className="tp-option-short"
                              dangerouslySetInnerHTML={{ __html: fmtEsc(t.short) }}
                            />
                          </span>
                          <span className="tp-option-mod">{modShort}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
