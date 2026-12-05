export function CodePanel({ code, error }: { code: string; error: string | null }) {
  return (
    <details className="codepanel">
      <summary>Kod ▼</summary>
      {error && <div className="error">Kod hatası (son çalışan kod çalmaya devam ediyor): {error}</div>}
      <pre>{code}</pre>
    </details>
  );
}
