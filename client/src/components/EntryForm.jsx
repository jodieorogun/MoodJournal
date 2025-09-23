import { useEffect, useState } from 'react';

export default function EntryForm({ onCreate }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Restore draft
  useEffect(() => {
    const saved = localStorage.getItem('draft') || '';
    setText(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem('draft', text);
  }, [text]);

  const MAX = 1000;
  const count = text.length;
  const tooLong = count > MAX;
  const canSubmit = !loading && text.trim() && !tooLong;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    try {
      setErr('');
      setLoading(true);
      await onCreate(text.trim());
      setText('');
      localStorage.removeItem('draft');
    } catch (e) {
      setErr(e.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
      <textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Write your entry…"
        style={{
          width: '100%',
          padding: 12,
          border: '1px solid #e5e7eb',
          borderRadius: 10,
          fontSize: 14,
          outline: 'none',
          color: '#0f172a',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          disabled={!canSubmit}
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            border: 'none',
            background: canSubmit ? '#2563eb' : '#94a3b8',
            color: 'white',
            cursor: canSubmit ? 'pointer' : 'not-allowed',
            fontWeight: 600,
          }}
        >
          {loading ? 'Analyzing…' : 'Save Entry'}
        </button>
        <small style={{ marginLeft: 'auto', opacity: tooLong ? 1 : 0.7, color: tooLong ? '#dc2626' : '#64748b' }}>
          {count}/{MAX} {tooLong ? '— too long' : ''}
        </small>
      </div>
      {err && <div style={{ color: 'crimson' }}>{err}</div>}
    </form>
  );
}
