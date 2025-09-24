export default function EntryList({ entries, onDelete }) {
  const arr = Array.isArray(entries) ? entries : [];
  if (!arr.length) {
    return <div style={{ opacity: 0.7, marginTop: 16 }}>No entries yet.</div>;
  }

  return (
    <div style={{ marginTop: 24 }}>
      {arr.map((e) => {
        const created = new Date(e.createdAt || Date.now()).toLocaleString();
        const color =
          e.sentiment === 'positive' ? '#16a34a' :
          e.sentiment === 'negative' ? '#dc2626' :
          '#475569';

        return (
          <div key={e._id} style={{
            padding: '12px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            marginBottom: 12
          }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ fontSize: 12, color: '#64748b' }}>{created}</div>
              <div style={{ marginLeft:'auto' }}>
                <button
                  onClick={() => onDelete?.(e._id)}
                  disabled={!e._id}
                  style={{
                    border:'1px solid #e2e8f0',
                    background:'#ff0000ff',
                    padding:'6px 10px',
                    borderRadius:8,
                    cursor:'pointer',
                    fontSize:12
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <div style={{ whiteSpace: 'pre-wrap', marginTop: 6, color: '#0f172a' }}>
              {e.text}
            </div>

            {'sentiment' in e && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  padding: '2px 10px',
                  borderRadius: 999,
                  background: '#eef2ff',
                  color,
                  fontWeight: 700,
                  fontSize: 12,
                }}>
                  {e.sentiment}
                </span>
                {typeof e.confidence === 'number' && (
                  <span style={{ fontSize: 12, color: '#475569' }}>
                    {Math.round(e.confidence * 100)}% confidence
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
