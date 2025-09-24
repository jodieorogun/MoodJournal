import { useEffect, useState } from 'react';

export default function EntryForm({ onCreate }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { setText(localStorage.getItem('draft') || ''); }, []);
  useEffect(() => { localStorage.setItem('draft', text); }, [text]);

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

  return (
    <form className="card" onSubmit={handleSubmit} style={{display:'grid', gap:12}}>
      <div className="kicker">New entry</div>
      <textarea
        className="input"
        placeholder="How are you feeling today?"
        value={text}
        onChange={e=>setText(e.target.value)}
      />
      <div className="row" style={{justifyContent:'space-between'}}>
        <div className="meta">
          <span>{count}/{MAX}</span>
          {tooLong && <span style={{color:'tomato'}}>Too long</span>}
        </div>
        <button className="btn" disabled={!canSubmit}>
          {loading ? 'Saving…' : 'Save entry'}
        </button>
      </div>
      {err && <div style={{ color:'tomato', fontSize:13 }}>{err}</div>}
    </form>
  );
}
