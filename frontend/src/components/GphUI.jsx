// GPI - Componentes comerciais
export function GphCard({ children, style }) {
  return <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 4px 14px rgba(0,0,0,.05)', border: '1px solid #f1f5f9', ...style }}>{children}</div>;
}
export function GphBadge({ tipo, valor }) {
  const map = {
    Aberto: { bg: '#fee2e2', cor: '#991b1b' },
    'Em Atendimento': { bg: '#fef9c3', cor: '#854d0e' },
    Fechado: { bg: '#dcfce7', cor: '#166534' },
    Alta: { bg: '#fee2e2', cor: '#991b1b' },
    Media: { bg: '#fef9c3', cor: '#854d0e' },
    Baixa: { bg: '#dcfce7', cor: '#166534' },
  };
  const c = map[valor] || map[tipo] || { bg: '#f1f5f9', cor: '#334155' };
  return <span style={{ background: c.bg, color: c.cor, padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>{valor || 'Não informado'}</span>;
}
export function GphEmpty({ emoji = '📭', titulo = 'Nenhum registro', texto = 'Crie o primeiro para começar.' }) {
  return <div style={{ textAlign: 'center', padding: 32, background: '#f8fafc', borderRadius: 16, border: '1px dashed #e2e8f0' }}><div style={{ fontSize: 32 }}>{emoji}</div><strong>{titulo}</strong><div style={{ color: '#94a3b8', fontSize: 13 }}>{texto}</div></div>;
}
export function GphLoading() {
  return <div style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>⏳ Carregando GPI...</div>;
}
export function GphHeader({ titulo, subtitulo, acao }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
    <div><h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>GPI <span style={{ color: '#2563eb' }}>•</span> {titulo}</h2><small style={{ color: '#64748b' }}>{subtitulo || 'Gestão de Produtos Integrados - Comercial'}</small></div>
    {acao}
  </div>;
}
