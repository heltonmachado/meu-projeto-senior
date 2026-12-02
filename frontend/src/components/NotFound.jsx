import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <div style={{ textAlign: "center", padding: "60px" }}>
      <h1>404 - Página não encontrada</h1>
      <p>A página que você procurou não existe.</p>
      <Link to="/dashboard">Voltar para Dashboard</Link>
    </div>
  );
}
