import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import Header from './components/Header';

import ComparisonDashboard from './components/ComparisonDashboard';
import SummaryReport from './components/SummaryReport';
import LiveTest from './components/LiveTest';
import type { TabId } from './types';

function AppContent() {
  const [activeTab, setActiveTab] = useState<TabId>('livetest');

  const handleNavigateToCompare = () => {
    setActiveTab('compare');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      <main
        style={{
          flex: 1,
          maxWidth: '1280px',
          width: '100%',
          margin: '0 auto',
          padding: '32px 24px 64px',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
          >
            {activeTab === 'livetest' && <LiveTest onNavigateToCompare={handleNavigateToCompare} />}
            {activeTab === 'compare' && <ComparisonDashboard />}
            {activeTab === 'report' && <SummaryReport />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer
        style={{
          padding: '16px 24px',
          textAlign: 'center',
          fontSize: '0.7rem',
          color: 'var(--color-text-muted)',
          borderTop: '1px solid rgba(51, 65, 85, 0.3)',
        }}
      >
        IMAX Enterprise AI Tool Evaluator — Proof of Concept · Built for internal evaluation purposes only
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
