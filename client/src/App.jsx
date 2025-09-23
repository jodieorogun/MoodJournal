import { useEffect, useState } from 'react';
import EntryForm from './components/EntryForm.jsx';
import EntryList from './components/EntryList.jsx';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function load() {
    try {
      setErr('');
      setLoading(true);
      const r = await fetch('/api/entries');
      setEntries(await r.json());
    } catch (e) {
      setErr(e.message || 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    const prev = entries;
    setEntries(prev => prev.filter(e => e._id !== id));
    if (String(id).startsWith('tmp-')) return;
    try {
      const r = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`Delete failed: ${r.status}`);
    } catch (e) {
      setEntries(prev);
      alert(e.message || 'Failed to delete');
    }
  }

  async function handleCreate(text) {
    const temp = { _id: `tmp-${Date.now()}`, text, sentiment: '…', confidence: 0, createdAt: new Date().toISOString() };
    setEntries(prev => [temp, ...prev]);
    try {
      const r = await fetch('/api/entries', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ text })
      });
      const saved = await r.json();
      setEntries(prev => [saved, ...prev.filter(x => x._id !== temp._id)]);
    } catch (e) {
      setEntries(prev => prev.filter(x => x._id !== temp._id));
      throw e;
    }
  }

  // ⬇️ Add this handler
  async function handleDeleteAll() {
    if (!entries.length) return;
    if (!confirm('Delete ALL entries? This cannot be undone.')) return;

    const prev = entries;
    setEntries([]); // optimistic

    try {
      const r = await fetch('/api/entries', { method: 'DELETE' });
      if (!r.ok) throw new Error(`Delete-all failed: ${r.status}`);
    } catch (e) {
      setEntries(prev); // rollback
      alert(e.message || 'Failed to delete all');
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ maxWidth:720, margin:'2rem auto', padding:16 }}>
      <h2>Mood Journal</h2>

      <EntryForm onCreate={handleCreate} />

      {/* ⬇️ This is the div you asked about — sits between the form and the list */}
      <div style={{ display:'flex', gap:8, alignItems:'center', margin:'12px 0' }}>
        <button
          onClick={handleDeleteAll}
          disabled={!entries.length}
          style={{
            padding:'8px 12px',
            border:'1px solid #e2e8f0',
            background:'#ff0000ff',
            borderRadius:8,
            cursor: entries.length ? 'pointer' : 'not-allowed'
          }}
          title={entries.length ? 'Delete all entries' : 'No entries to delete'}
        >
          Delete all
        </button>
        <div style={{ marginLeft:'auto', opacity:.7, fontSize:12 }}>
          {entries.length} entr{entries.length === 1 ? 'y' : 'ies'}
        </div>
      </div>

      {err && <div style={{ color:'crimson', marginTop:12 }}>{err}</div>}

      {loading
        ? <div style={{ marginTop:16 }}>Loading…</div>
        : <EntryList entries={entries} onDelete={handleDelete} />}
    </div>
  );
}
