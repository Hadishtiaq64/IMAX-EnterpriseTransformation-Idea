import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sliders, CheckCircle, Info } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { ToolScores } from '../types';
import { CRITERIA_LABELS, CRITERIA_DESCRIPTIONS } from '../types';
import { computeWeightedScore, getScoreColor, getWeightedScoreColor, WEIGHTS } from '../utils/weights';

const defaultScores: ToolScores = {
  accuracy: 3,
  easeOfIntegration: 3,
  dataPrivacy: 3,
  costEffectiveness: 3,
  businessValue: 3,
};

const criteriaKeys: (keyof ToolScores)[] = [
  'accuracy',
  'easeOfIntegration',
  'dataPrivacy',
  'costEffectiveness',
  'businessValue',
];

export default function ScoringInterface() {
  const { state, dispatch } = useAppContext();
  const [selectedToolId, setSelectedToolId] = useState<string>('');
  const [scores, setScores] = useState<ToolScores>(defaultScores);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hoveredCriteria, setHoveredCriteria] = useState<string | null>(null);

  const tools = state.tools;
  const selectedTool = tools.find((t) => t.id === selectedToolId);

  // Pre-fill scores if tool already has them
  const handleToolSelect = (id: string) => {
    setSelectedToolId(id);
    const tool = tools.find((t) => t.id === id);
    if (tool?.scores) {
      setScores(tool.scores);
    } else {
      setScores(defaultScores);
    }
  };

  const updateScore = (key: keyof ToolScores, value: number) => {
    setScores((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (!selectedToolId) return;
    dispatch({ type: 'UPDATE_SCORES', payload: { id: selectedToolId, scores } });
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const weighted = computeWeightedScore(scores);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ maxWidth: '780px', margin: '0 auto' }}
    >
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
          <Sliders size={20} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
          Score AI Tool
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Rate each tool across standardized enterprise evaluation criteria.
        </p>
      </div>

      {/* Tool Selector */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
        <label className="label-text" htmlFor="score-tool-select">Select Tool to Evaluate</label>
        <select
          id="score-tool-select"
          className="select-field"
          value={selectedToolId}
          onChange={(e) => handleToolSelect(e.target.value)}
        >
          <option value="">— Choose a tool —</option>
          {tools.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} {t.scores ? '(scored)' : '(unscored)'}
            </option>
          ))}
        </select>
      </div>

      {/* Scoring Panel */}
      <AnimatePresence mode="wait">
        {selectedTool && (
          <motion.div
            key={selectedToolId}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <div className="glass-card" style={{ padding: '32px' }}>
              {/* Tool Info */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '28px',
                  paddingBottom: '20px',
                  borderBottom: '1px solid var(--color-border-default)',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    color: 'white',
                    flexShrink: 0,
                  }}
                >
                  {selectedTool.name.charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{selectedTool.name}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '2px 0 0' }}>
                    {selectedTool.description.length > 100
                      ? selectedTool.description.slice(0, 100) + '...'
                      : selectedTool.description}
                  </p>
                </div>
                {/* Live Weighted Score */}
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  <div
                    style={{
                      fontSize: '1.8rem',
                      fontWeight: 800,
                      color: getWeightedScoreColor(weighted),
                      lineHeight: 1,
                    }}
                  >
                    {weighted.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                    WEIGHTED
                  </div>
                </div>
              </div>

              {/* Criteria Sliders */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {criteriaKeys.map((key) => (
                  <div key={key}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                          {CRITERIA_LABELS[key]}
                        </span>
                        <span
                          style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', fontWeight: 500 }}
                        >
                          ({(WEIGHTS[key] * 100).toFixed(0)}%)
                        </span>
                        <div
                          style={{ position: 'relative', cursor: 'help' }}
                          onMouseEnter={() => setHoveredCriteria(key)}
                          onMouseLeave={() => setHoveredCriteria(null)}
                        >
                          <Info size={14} color="var(--color-text-muted)" />
                          {hoveredCriteria === key && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              style={{
                                position: 'absolute',
                                bottom: '100%',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                background: 'var(--color-bg-elevated)',
                                border: '1px solid var(--color-border-default)',
                                borderRadius: '8px',
                                padding: '8px 12px',
                                fontSize: '0.75rem',
                                color: 'var(--color-text-secondary)',
                                whiteSpace: 'nowrap',
                                marginBottom: '6px',
                                zIndex: 10,
                              }}
                            >
                              {CRITERIA_DESCRIPTIONS[key]}
                            </motion.div>
                          )}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '1rem',
                          fontWeight: 700,
                          color: getScoreColor(scores[key]),
                          minWidth: '28px',
                          textAlign: 'right',
                        }}
                      >
                        {scores[key]}
                      </span>
                    </div>

                    {/* Score Dots */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => updateScore(key, v)}
                          style={{
                            flex: 1,
                            height: '40px',
                            borderRadius: '8px',
                            border: `2px solid ${
                              scores[key] >= v ? getScoreColor(v) : 'var(--color-border-default)'
                            }`,
                            background:
                              scores[key] >= v
                                ? `${getScoreColor(v)}20`
                                : 'rgba(10, 15, 26, 0.4)',
                            color: scores[key] >= v ? getScoreColor(v) : 'var(--color-text-muted)',
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            fontFamily: 'var(--font-display)',
                          }}
                          id={`score-${key}-${v}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Submit */}
              <button
                className="btn-primary"
                onClick={handleSubmit}
                style={{ width: '100%', padding: '14px', marginTop: '32px' }}
                id="submit-scores"
              >
                <CheckCircle size={16} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Save Scores
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* No Tools Message */}
      {tools.length === 0 && (
        <div
          className="glass-card"
          style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-muted)' }}
        >
          <p>No tools added yet. Add a tool in the "Add Tool" tab first.</p>
        </div>
      )}

      {/* Success Toast */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="toast"
          >
            <CheckCircle size={16} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#10b981' }} />
            Scores saved successfully
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
