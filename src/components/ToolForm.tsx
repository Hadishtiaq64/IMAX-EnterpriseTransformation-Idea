import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CheckCircle, Globe, FileText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { Category, CostTier } from '../types';
import { CATEGORY_LABELS, COST_TIER_LABELS } from '../types';
import { useEffect } from 'react';

interface FormData {
  name: string;
  category: Category;
  costTier: CostTier;
  url: string;
  description: string;
}

const initialForm: FormData = {
  name: '',
  category: 'text-generation',
  costTier: 'freemium',
  url: '',
  description: '',
};

interface ToolFormProps {
  prefillData?: { name: string; category: string } | null;
  onClearPrefill?: () => void;
}

export default function ToolForm({ prefillData, onClearPrefill }: ToolFormProps) {
  const { dispatch } = useAppContext();
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (prefillData) {
      setForm((prev) => ({
        ...prev,
        name: prefillData.name,
        category: (prefillData.category as Category) || 'text-generation',
      }));
      if (onClearPrefill) onClearPrefill();
    }
  }, [prefillData, onClearPrefill]);

  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!form.name.trim()) newErrors.name = 'Tool name is required';
    if (!form.description.trim()) newErrors.description = 'Description is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    dispatch({
      type: 'ADD_TOOL',
      payload: {
        name: form.name.trim(),
        category: form.category,
        costTier: form.costTier,
        url: form.url.trim(),
        description: form.description.trim(),
      },
    });

    setForm(initialForm);
    setErrors({});
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ maxWidth: '680px', margin: '0 auto' }}
    >
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
          <Plus size={20} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
          Add New AI Tool
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Register an AI tool for evaluation by your team.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="glass-card" style={{ padding: '32px' }}>
          {/* Tool Name */}
          <div style={{ marginBottom: '24px' }}>
            <label className="label-text" htmlFor="tool-name">Tool Name</label>
            <input
              id="tool-name"
              className="input-field"
              type="text"
              placeholder="e.g. GPT-4o, Claude 3.5 Sonnet"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
            {errors.name && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ color: '#f43f5e', fontSize: '0.8rem', marginTop: '6px' }}
              >
                {errors.name}
              </motion.p>
            )}
          </div>

          {/* Category + Cost Tier */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
            <div>
              <label className="label-text" htmlFor="tool-category">Category</label>
              <select
                id="tool-category"
                className="select-field"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value as Category)}
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Cost Tier</label>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                {(Object.entries(COST_TIER_LABELS) as [CostTier, string][]).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateField('costTier', value)}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: `1px solid ${form.costTier === value ? '#3b82f6' : 'var(--color-border-default)'}`,
                      background:
                        form.costTier === value ? 'rgba(59, 130, 246, 0.15)' : 'rgba(10, 15, 26, 0.6)',
                      color: form.costTier === value ? '#60a5fa' : 'var(--color-text-secondary)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      fontFamily: 'var(--font-display)',
                    }}
                    id={`cost-tier-${value}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* URL */}
          <div style={{ marginBottom: '24px' }}>
            <label className="label-text" htmlFor="tool-url">
              <Globe size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              URL (optional)
            </label>
            <input
              id="tool-url"
              className="input-field"
              type="url"
              placeholder="https://example.com"
              value={form.url}
              onChange={(e) => updateField('url', e.target.value)}
            />
          </div>

          {/* Description */}
          <div style={{ marginBottom: '28px' }}>
            <label className="label-text" htmlFor="tool-description">
              <FileText size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Description
            </label>
            <textarea
              id="tool-description"
              className="input-field"
              placeholder="Describe the tool's capabilities, use cases, and how it would benefit the team..."
              rows={4}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              style={{ resize: 'vertical', minHeight: '100px' }}
            />
            {errors.description && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ color: '#f43f5e', fontSize: '0.8rem', marginTop: '6px' }}
              >
                {errors.description}
              </motion.p>
            )}
          </div>

          {/* Submit */}
          <button type="submit" className="btn-primary" style={{ width: '100%', padding: '14px' }} id="submit-tool">
            <Plus size={16} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            Add Tool to Evaluation Pipeline
          </button>
        </div>
      </form>

      {/* Success Toast */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="toast"
          >
            <CheckCircle size={16} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#10b981' }} />
            Tool added successfully
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
