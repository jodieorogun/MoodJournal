import { useEffect, useState } from 'react';
import EntryForm from './components/EntryForm.jsx';
import EntryList from './components/EntryList.jsx';
import './styles.css';

// Base API (Vite) – falls back to same-origin if not set
const API = import.meta?.env?.VITE_API_URL || '';

async function toJSON(res) {
  const ct = res.headers.get('content-type') || '';
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${text.slice(0,200)}`);
  if (!ct.includes('application/json')) throw new Error(`Non-JSON: ${text.slice(0,200)}`);
  return JSON.parse(text);
}

export default function App() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function load() {
    try {
      setErr(''); setLoading(true);
      const r = await fetch(`${API}/api/entries`);
      const data = await toJSON(r);
      const items = Array.isArray(data) ? data : (data.items || []);
      setEntries(items);
    } catch (e) {
      console.error(e);
      setErr(e.message || 'Failed to load entries');
      setEntries([]); // keep UI stable
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(text) {
    // optimistic placeholder (matches server shape)
    const temp = {
      _id: `tmp-${Date.now()}`,
      text,
      sentiment: { label: 'pending', score: 0 },
      createdAt: new Date().toISOString(),
    };
    setEntries(prev => [temp, ...(Array.isArray(prev) ? prev : [])]);

    try {
      const r = await fetch(`${API}/api/entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      const saved = await toJSON(r);
      setEntries(prev => {
        const arr = Array.isArray(prev) ? prev : [];
        return [saved, ...arr.filter(x => x._id !== temp._id)];
      });
    } catch (e) {
      console.error(e);
      // revert optimistic item + show error (don’t throw—avoid blank screen)
      setEntries(prev => (Array.isArray(prev) ? prev.filter(x => x._id !== temp._id) : []));
      setErr(e.message || 'Failed to create entry');
    }
  }

  async function handleDelete(id) {
    const prev = entries;
    setEntries(arr => (Array.isArray(arr) ? arr.filter(e => e._id !== id) : []));
    if (String(id).startsWith('tmp-')) return; // nothing to delete on server

    try {
      const r = await fetch(`${API}/api/entries/${id}`, { method: 'DELETE' });
      if (!r.ok) {
        const text = await r.text().catch(() => '');
        throw new Error(`Delete failed: ${r.status} ${text.slice(0,120)}`);
      }
    } catch (e) {
      console.error(e);
      setEntries(prev); // rollback
      alert(e.message || 'Failed to delete');
    }
  }

  async function handleDeleteAll() {
    if (!entries.length) return;
    if (!confirm('Delete ALL entries? This cannot be undone.')) return;
    const prev = entries; setEntries([]);
    try {
      const r = await fetch(`${API}/api/entries`, { method: 'DELETE' });
      if (!r.ok) {
        const text = await r.text().catch(() => '');
        throw new Error(`Delete-all failed: ${r.status} ${text.slice(0,120)}`);
      }
    } catch (e) {
      console.error(e);
      setEntries(prev);
      alert(e.message || 'Failed to delete all');
    }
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
