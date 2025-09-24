import { useEffect, useState } from 'react';
import EntryForm from './components/EntryForm.jsx';
import EntryList from './components/EntryList.jsx';
import './styles.css';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function load() {
    try {
      setErr(''); setLoading(true);
      const r = await fetch('/api/entries');
      const data = await r.json();
      const items = Array.isArray(data) ? data : (data.items || []);
      setEntries(items);
    } catch (e) {
      setErr(e.message || 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(text) {
    const temp = { _id:`tmp-${Date.now()}`, text, sentiment:'…', confidence:0, createdAt:new Date().toISOString() };
    setEntries(prev => [temp, ...(Array.isArray(prev) ? prev : [])]);
    try {
      const r = await fetch('/api/entries', {
        method: 'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ text })
      });
      const saved = await r.json();
      if (!r.ok) throw new Error(saved?.error || `Create failed: ${r.status}`);
      setEntries(prev => {
        const arr = Array.isArray(prev) ? prev : [];
        return [saved, ...arr.filter(x => x._id !== temp._id)];
      });
    } catch (e) {
      setEntries(prev => (Array.isArray(prev) ? prev.filter(x => x._id !== temp._id) : []));
      throw e;
    }
  }

  async function handleDelete(id) {
    const prev = entries;
    setEntries(prev => (Array.isArray(prev) ? prev.filter(e => e._id !== id) : []));
    if (String(id).startsWith('tmp-')) return;
    try {
      const r = await fetch(`/api/entries/${id}`, { method:'DELETE' });
      if (!r.ok) throw new Error(`Delete failed: ${r.status}`);
    } catch (e) {
      setEntries(prev);
      alert(e.message || 'Failed to delete');
    }
  }

  async function handleDeleteAll() {
    if (!entries.length) return;
    if (!confirm('Delete ALL entries? This cannot be undone.')) return;
    const prev = entries; setEntries([]);
    try {
      const r = await fetch('/api/entries', { method:'DELETE' });
      if (!r.ok) throw new Error(`Delete-all failed: ${r.status}`);
    } catch (e) { setEntries(prev); alert(e.message || 'Failed to delete all'); }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="viewport">
      <div className="container">
        <div className="header">
          <div className="title">Mood Journal</div>
          <div className="subtle">Simple sentiment tracker</div>
        </div>

        <EntryForm onCreate={handleCreate} />

        <div className="toolbar">
          <button className="btn btn-ghost" onClick={handleDeleteAll} disabled={!entries.length}>
            Delete all
          </button>
          <div style={{ marginLeft:'auto' }} className="subtle">
            {entries.length} entr{entries.length === 1 ? 'y' : 'ies'}
          </div>
        </div>

        {err && <div className="card" style={{ color:'tomato', marginTop:12 }}>{err}</div>}
        {loading
          ? <div className="card" style={{ marginTop:16 }}>Loading…</div>
          : <EntryList entries={entries} onDelete={handleDelete} />
        }
        <div className="space" />
      </div>
    </div>
  );
}
