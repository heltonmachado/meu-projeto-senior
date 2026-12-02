// Componente de estado vazio - só visual, não muda lógica
export default function EmptyState({ titulo = "Nenhum registro encontrado", texto = "Não há dados para exibir no momento." }) {
  return (
    <div style={{ textAlign: "center", padding: "32px", background: "#fff", borderRadius: "16px", border: "1px solid #e2e8f0" }}>
      <h3 style={{ margin: 0 }}>{titulo}</h3>
      <p style={{ color: "#64748b" }}>{texto}</p>
    </div>
  );
}
