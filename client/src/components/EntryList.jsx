export default function EntryList({ entries, onDelete }) {
  const arr = Array.isArray(entries) ? entries : [];
  if (!arr.length) {
    return <div style={{ opacity: 0.7, marginTop: 16 }}>No entries yet.</div>;
  }

  // normalize sentiment into { label, score }
  function getSentiment(e) {
    const s = e?.sentiment;
    if (!s) return { label: "pending", score: undefined };
    if (typeof s === "string") {
      // legacy shape: "positive" | "negative" | "neutral" | "pos" | "neg" | "neu"
      const t = s.toLowerCase();
      if (t.startsWith("pos")) return { label: "pos", score: e?.confidence };
      if (t.startsWith("neg")) return { label: "neg", score: e?.confidence };
      if (t.startsWith("neu")) return { label: "neu", score: e?.confidence };
      return { label: "pending", score: e?.confidence };
    }
    // new shape: { label: "pos"|"neu"|"neg", score: 0..1 }
    return { label: s.label || "pending", score: s.score };
  }

  function chipColor(label) {
    if (label === "pos" || label === "positive") return "#16a34a";
    if (label === "neg" || label === "negative") return "#dc2626";
    if (label === "neu" || label === "neutral") return "#475569";
    return "#475569"; // pending/unknown
  }

  function labelText(label) {
    if (label === "pos") return "positive";
    if (label === "neg") return "negative";
    if (label === "neu") return "neutral";
    return "pending";
  }

  return (
    <div style={{ marginTop: 24 }}>
      {arr.map((e) => {
        const created = new Date(e.createdAt || Date.now()).toLocaleString();
        const { label, score } = getSentiment(e);
        const color = chipColor(label);

        return (
          <div
            key={e._id}
            style={{
              padding: "12px 14px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              marginBottom: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>{created}</div>
              <div style={{ marginLeft: "auto" }}>
                <button
                  onClick={() => onDelete?.(e._id)}
                  disabled={!e._id}
                  style={{
                    border: "1px solid #e2e8f0",
                    background: "#ff0000",
                    color: "white",
                    padding: "6px 10px",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontSize: 12,
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <div style={{ whiteSpace: "pre-wrap", marginTop: 6, color: "#0f172a" }}>
              {e.text}
            </div>

            <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  padding: "2px 10px",
                  borderRadius: 999,
                  background: "#eef2ff",
                  color,
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                {labelText(label)}
              </span>
              {typeof score === "number" && !Number.isNaN(score) && (
                <span style={{ fontSize: 12, color: "#475569" }}>
                  {Math.round(score * 100)}% confidence
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
