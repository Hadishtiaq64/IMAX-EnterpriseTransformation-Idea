import { useState, type RefObject } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Download, CheckCircle, FileCode2 } from 'lucide-react';

interface ExportShareProps {
  report: string;
  reportRef: RefObject<HTMLDivElement | null>;
}

export default function ExportShare({ report, reportRef }: ExportShareProps) {
  const [copiedToast, setCopiedToast] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = report;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = `# AI Tool Evaluation Report\n\n**Prepared for:** IMAX Corporation\n**Prepared by:** Abdul-Hadi Ishtiaq\n**Date:** ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}\n\n---\n\n${report}`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = md;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    setDownloading(true);

    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = reportRef.current;

      const opt = {
        margin: [0.75, 0.75, 0.75, 0.75] as [number, number, number, number],
        filename: 'IMAX_AI_Tool_Evaluation_Report.pdf',
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: '#111827',
        },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('PDF generation failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button className="btn-secondary" onClick={handleCopy} id="copy-report">
          <Copy size={14} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Copy to Clipboard
        </button>
        <button className="btn-secondary" onClick={handleCopyMarkdown} id="copy-markdown">
          <FileCode2 size={14} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Export as Notion-ready Markdown
        </button>
        <button
          className="btn-secondary"
          onClick={handleDownloadPDF}
          disabled={downloading}
          id="download-pdf"
        >
          <Download size={14} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          {downloading ? 'Generating PDF...' : 'Download as PDF'}
        </button>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {copiedToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="toast"
          >
            <CheckCircle size={16} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#10b981' }} />
            Copied to clipboard
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
