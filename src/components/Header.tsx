import { motion } from 'framer-motion';
import { Brain, Sparkles } from 'lucide-react';
import type { TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const tabs: { id: TabId; label: string }[] = [
  { id: 'livetest', label: 'Arena' },
  { id: 'compare', label: 'Leaderboard' },
  { id: 'report', label: 'Report' },
];

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(20px)',
        background: 'rgba(10, 15, 26, 0.85)',
        borderBottom: '1px solid rgba(51, 65, 85, 0.5)',
      }}
    >
      {/* Top accent line */}
      <div
        style={{
          height: '3px',
          background: 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 50%, #3b82f6 100%)',
          backgroundSize: '200% 100%',
          animation: 'gradient-shift 3s ease infinite',
        }}
      />

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
        {/* Branding Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '16px',
            paddingBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)',
              }}
            >
              <Brain size={22} color="white" />
            </motion.div>
            <div>
              <h1
                style={{
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  letterSpacing: '-0.01em',
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                <span className="gradient-text">IMAX Enterprise</span>{' '}
                <span style={{ color: '#f1f5f9' }}>AI Tool Evaluator</span>
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#a78bfa',
                    background: 'rgba(139, 92, 246, 0.12)',
                    border: '1px solid rgba(139, 92, 246, 0.25)',
                    padding: '2px 8px',
                    borderRadius: '4px',
                  }}
                >
                  <Sparkles size={10} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                  Proof of Concept
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav style={{ display: 'flex', gap: '4px', paddingBottom: '0' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => onTabChange(tab.id)}
              id={`tab-${tab.id}`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div
                  layoutId="tab-underline"
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: '2px',
                    background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                    borderRadius: '1px',
                  }}
                />
              )}
            </button>
          ))}
        </nav>
      </div>

      <style>{`
        @keyframes gradient-shift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .tab-button {
          position: relative;
        }
      `}</style>
    </header>
  );
}
