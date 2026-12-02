export default function Loading({ texto = "Carregando..." }) {
  return <div style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>{texto}</div>;
}
