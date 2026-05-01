import { motion } from 'framer-motion';
import { X, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { AITool, ToolScores } from '../types';
import { CRITERIA_LABELS } from '../types';
import { getScoreColor } from '../utils/weights';

interface ScoreHistoryModalProps {
  tool: AITool;
  onClose: () => void;
}

const criteriaKeys: (keyof ToolScores)[] = [
  'accuracy',
  'easeOfIntegration',
  'dataPrivacy',
  'costEffectiveness',
  'businessValue',
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ScoreHistoryModal({ tool, onClose }: ScoreHistoryModalProps) {
  const history = tool.scoreHistory || [];

  return (
    <>
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 60,
        }}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.25 }}
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 70,
          width: '90%',
          maxWidth: '640px',
          maxHeight: '80vh',
          overflowY: 'auto',
        }}
      >
        <div className="glass-card" style={{ padding: '0' }}>
          {/* Header */}
          <div
            style={{
              padding: '20px 24px',
              borderBottom: '1px solid var(--color-border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: 'rgba(30, 41, 59, 0.95)',
              backdropFilter: 'blur(12px)',
              borderRadius: '16px 16px 0 0',
              zIndex: 1,
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                <Clock size={16} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
                Scoring History — {tool.name}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: '4px 0 0' }}>
                {history.length} revision{history.length !== 1 ? 's' : ''} recorded
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(51, 65, 85, 0.5)',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--color-text-secondary)',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(244, 63, 94, 0.2)';
                (e.currentTarget as HTMLElement).style.color = '#f43f5e';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(51, 65, 85, 0.5)';
                (e.currentTarget as HTMLElement).style.color = 'var(--color-text-secondary)';
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* History Entries */}
          <div style={{ padding: '20px 24px' }}>
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
                <Clock size={32} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
                <p>No scoring history yet. Score changes will be tracked automatically.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[...history].reverse().map((entry, idx) => {
                  const prevEntry = idx < history.length - 1 ? [...history].reverse()[idx + 1] : null;

                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        background: idx === 0 ? 'rgba(59, 130, 246, 0.08)' : 'rgba(10, 15, 26, 0.4)',
                        border: `1px solid ${idx === 0 ? 'rgba(59, 130, 246, 0.2)' : 'rgba(51, 65, 85, 0.3)'}`,
                      }}
                    >
                      {/* Timestamp + Total */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {idx === 0 && (
                            <span
                              style={{
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                color: '#60a5fa',
                                background: 'rgba(59, 130, 246, 0.15)',
                                padding: '2px 6px',
                                borderRadius: '4px',
                              }}
                            >
                              Latest
                            </span>
                          )}
                          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                            {formatDate(entry.timestamp)}
                          </span>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: getScoreColor(entry.weightedTotal) }}>
                          {entry.weightedTotal.toFixed(2)}/5.00
                        </span>
                      </div>

                      {/* Per-criteria scores */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '6px' }}>
                        {criteriaKeys.map((key) => {
                          const curr = entry.scores[key];
                          const prev = prevEntry?.scores[key];
                          const diff = prev !== undefined ? curr - prev : 0;

                          return (
                            <div
                              key={key}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: '0.75rem',
                                padding: '4px 8px',
                                borderRadius: '6px',
                                background: diff !== 0 ? (diff > 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)') : 'transparent',
                              }}
                            >
                              <span style={{ color: 'var(--color-text-muted)' }}>{CRITERIA_LABELS[key]}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontWeight: 600, color: getScoreColor(curr) }}>{curr}</span>
                                {diff !== 0 && (
                                  <span
                                    style={{
                                      fontSize: '0.65rem',
                                      fontWeight: 600,
                                      color: diff > 0 ? '#10b981' : '#f43f5e',
                                      display: 'flex',
                                      alignItems: 'center',
                                    }}
                                  >
                                    {diff > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                                    {diff > 0 ? '+' : ''}{diff}
                                  </span>
                                )}
                                {diff === 0 && prev !== undefined && (
                                  <Minus size={10} style={{ color: 'var(--color-text-muted)', opacity: 0.4 }} />
                                )}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}
