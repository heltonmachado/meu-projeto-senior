import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTop, setSearchTop] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const handleLogout = useCallback(async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); }, [navigate]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products');
      const list = Array.isArray(data) ? data : (data?.data || []);
      setProducts(list);
    } catch { setProducts([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const total = products.length;
  const valorTotal = products.reduce((s, p) => s + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
  const precoMedio = total ? products.reduce((s, p) => s + (Number(p.price) || 0), 0) / total : 0;
  const baixoEstoque = products.filter(p => (Number(p.stock) || 0) < 5).length;
  const maisCaro = products.length ? [...products].sort((a, b) => Number(b.price) - Number(a.price))[0] : null;
  const faixaPreco = useMemo(() => {
    const ate100 = products.filter(p => Number(p.price) <= 100).length;
    const ate500 = products.filter(p => Number(p.price) > 100 && Number(p.price) <= 500).length;
    const acima500 = products.filter(p => Number(p.price) > 500).length;
    return [{ label: 'Até R$ 100', val: ate100, color: '#3b82f6' }, { label: 'R$ 100 a 500', val: ate500, color: '#22c55e' }, { label: 'Acima R$ 500', val: acima500, color: '#f59e0b' }];
  }, [products]);
  const estoqueFaixas = useMemo(() => {
    const sem = products.filter(p => Number(p.stock) === 0).length;
    const baixo = products.filter(p => Number(p.stock) >= 1 && Number(p.stock) <= 4).length;
    const normal = products.filter(p => Number(p.stock) >= 5 && Number(p.stock) <= 20).length;
    const alto = products.filter(p => Number(p.stock) > 20).length;
    const max = Math.max(1, sem, baixo, normal, alto);
    return [
      { label: 'Sem estoque', val: sem, pct: Math.round(sem / max * 100), color: '#ef4444' },
      { label: 'Baixo (1-4)', val: baixo, pct: Math.round(baixo / max * 100), color: '#f59e0b' },
      { label: 'Normal (5-20)', val: normal, pct: Math.round(normal / max * 100), color: '#3b82f6' },
      { label: 'Alto (+20)', val: alto, pct: Math.round(alto / max * 100), color: '#22c55e' },
    ];
  }, [products]);
  const inteligencia = useMemo(() => {
    if (!total) return [{ label: 'Oportunidade - abaixo da média', val: 0, pct: 0, color: '#22c55e' }, { label: 'Preço equilibrado', val: 0, pct: 0, color: '#e2e8f0' }, { label: 'Premium - acima da média', val: 0, pct: 0, color: '#f59e0b' }];
    const abaixo = products.filter(p => Number(p.price) < precoMedio).length;
    const acima = products.filter(p => Number(p.price) > precoMedio).length;
    const eq = total - abaixo - acima;
    const max = Math.max(1, abaixo, eq, acima);
    return [
      { label: 'Oportunidade - abaixo da média', val: abaixo, pct: Math.round(abaixo / max * 100), color: '#22c55e' },
      { label: 'Preço equilibrado', val: eq, pct: Math.round(eq / max * 100), color: '#cbd5e1' },
      { label: 'Premium - acima da média', val: acima, pct: Math.round(acima / max * 100), color: '#f59e0b' },
    ];
  }, [products, precoMedio, total]);
  const recentes = useMemo(() => [...products].slice(-4).reverse(), [products]);
  const donutBg = `conic-gradient(${faixaPreco.map((f, i) => `${f.color} ${faixaPreco.slice(0, i).reduce((s, x) => s + x.val, 0) / Math.max(1, total) * 360}deg ${(faixaPreco.slice(0, i + 1).reduce((s, x) => s + x.val, 0)) / Math.max(1, total) * 360}deg`).join(', ')})`;

  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="app-logo">GPI<span>Gestão de Produto Integrados</span></div>
        <button className="app-menu active"><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button>
      </aside>
      <div className="app-main">
        <div className="app-topbar">
          <button className="app-hamburger" onClick={() => setMenuOpen(v => !v)}>Menu</button>
          <div><h2 style={{ margin: 0 }}>Dashboard</h2><small style={{ color: '#64748b' }}>Visão geral em tempo real</small></div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <input value={searchTop} onChange={e => setSearchTop(e.target.value)} placeholder="Buscar no dashboard..." style={{ padding: '9px 14px', borderRadius: 99, border: '1px solid #e2e8f0', background: '#f8fafc', outline: 'none', minWidth: 220 }} />
            <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#1e2a4a,#3b82f6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>H</div>
          </div>
        </div>
        <div className="app-content"><div className="products-page">
          <style>{`
            .dash2026-card { background: #fff; border: 1px solid #eef1f5; border-radius: 20px; padding: 20px; box-shadow: 0 4px 20px rgba(15,23,42,.04); transition: .2s; }
            .dash2026-card:hover { transform: translateY(-3px); box-shadow: 0 12px 28px rgba(15,23,42,.08); }
            .kpi-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
            .hero2026 { background: linear-gradient(120deg,#0f1e3d 0%,#1e3a6e 55%,#2563eb 100%); border-radius: 24px; padding: 28px; color: #fff; position: relative; overflow: hidden; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
            .hero2026:before { content: ''; position: absolute; width: 320px; height: 320px; background: radial-gradient(circle, rgba(255,255,255,.22), transparent 70%); right: -80px; top: -120px; border-radius: 50%; }
            .hero2026:after { content: ''; position: absolute; width: 220px; height: 220px; background: radial-gradient(circle, rgba(34,197,94,.35), transparent 70%); left: -60px; bottom: -120px; border-radius: 50%; }
            .hero2026 h2 { margin: 0; font-size: 26px; letter-spacing: -.5px; position: relative; z-index: 1; }
            .hero2026 small { opacity: .85; position: relative; z-index: 1; }
            .btn-hero { position: relative; z-index: 1; padding: 10px 16px; border-radius: 99px; border: none; font-weight: 700; cursor: pointer; }
            .bar-track { height: 10px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
            .bar-fill { height: 100%; border-radius: 99px; transition: width .6s; }
          `}</style>
          <div className="hero2026">
            <div><h2>Visão geral da operação</h2><small>Acompanhe produtos, estoque e inteligência de preço em um só lugar</small><div style={{ marginTop: 10, display: 'flex', gap: 8 }}><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>● Sistema online</span><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>{total} itens ativos</span><span style={{ background: baixoEstoque > 0 ? '#fee2e2' : 'rgba(255,255,255,.18)', color: baixoEstoque > 0 ? '#991b1b' : '#fff', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>{baixoEstoque > 0 ? `⚠ ${baixoEstoque} com baixo estoque` : '✓ Estoque saudável'}</span></div></div>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn-hero" style={{ background: '#fff', color: '#0f1e3d' }} onClick={() => navigate('/products')}>Ver Produtos →</button><button className="btn-hero" style={{ background: 'rgba(255,255,255,.18)', color: '#fff', border: '1px solid rgba(255,255,255,.25)' }} onClick={() => navigate('/chamados')}>Ver Chamados</button></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16 }} className="gph-grid-4">
            <div className="dash2026-card" style={{ borderTop: '4px solid #2563eb' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><small style={{ color: '#64748b' }}>Total itens</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1 }}>{total}</div><small style={{ color: '#64748b' }}>Cadastrados no sistema</small></div><span className="kpi-icon" style={{ background: '#eff6ff' }}>📦</span></div><div style={{ marginTop: 10, fontSize: 12, color: '#16a34a', background: '#f0fdf4', display: 'inline-block', padding: '4px 8px', borderRadius: 99 }}>▲ +{total} este mês</div></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #22c55e' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><small style={{ color: '#64748b' }}>Valor total</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1 }}>R$ {valorTotal.toFixed(2)}</div><small style={{ color: '#64748b' }}>Soma dos preços</small></div><span className="kpi-icon" style={{ background: '#f0fdf4' }}>💰</span></div><div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>Ticket médio <strong style={{ color: '#0f172a' }}>R$ {precoMedio.toFixed(2)}</strong></div></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #f59e0b' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><small style={{ color: '#64748b' }}>Preço médio</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1 }}>R$ {precoMedio.toFixed(2)}</div><small style={{ color: '#64748b' }}>Mais caro: {maisCaro ? maisCaro.name : '-'}</small></div><span className="kpi-icon" style={{ background: '#fefce8' }}>📊</span></div><div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>Base em <strong style={{ color: '#0f172a' }}>{total} produtos</strong></div></div>
            <div className="dash2026-card" style={{ borderTop: baixoEstoque > 0 ? '4px solid #ef4444' : '4px solid #22c55e' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><small style={{ color: '#64748b' }}>Baixo estoque</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1, color: baixoEstoque > 0 ? '#dc2626' : '#0f172a' }}>{baixoEstoque}</div><small style={{ color: '#64748b' }}>Abaixo de 5 unidades</small></div><span className="kpi-icon" style={{ background: '#fef2f2' }}>⚠</span></div><div style={{ marginTop: 10, fontSize: 12, color: baixoEstoque > 0 ? '#dc2626' : '#16a34a', fontWeight: 700 }}>{baixoEstoque > 0 ? 'Atenção necessária' : 'Estoque saudável ✓'}</div></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Produtos por Faixa de Preço</h3><div style={{ display: 'flex', gap: 18, alignItems: 'center' }}><div style={{ width: 132, height: 132, borderRadius: '50%', background: total ? donutBg : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 88, height: 88, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 24 }}>{total}</strong><small style={{ color: '#64748b' }}>total</small></div></div><div style={{ flex: 1 }}>{faixaPreco.map(f => <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: f.color, marginRight: 8 }} />{f.label}</span><strong>{f.val}</strong></div>)}</div></div></div>
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Produtos por Estoque</h3>{estoqueFaixas.map(f => <div key={f.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{f.label}</span><strong>{f.val} <small style={{ color: '#94a3b8' }}>{total ? Math.round((f.val / total) * 100) : 0}%</small></strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${f.pct}%`, background: f.color }} /></div></div>)}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Inteligência de Preço</h3><p style={{ fontSize: 12, color: '#64748b', margin: '0 0 12px', background: '#f8fafc', padding: 10, borderRadius: 10 }}>Média atual: <strong style={{ color: '#0f172a' }}>R$ {precoMedio.toFixed(2)}</strong> • Use para decidir onde subir ou baixar preço.</p>{inteligencia.map(f => <div key={f.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{f.label}</span><strong>{f.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${f.pct}%`, background: f.color }} /></div></div>)}<div style={{ display: 'flex', gap: 8, marginTop: 16 }}><button onClick={() => navigate('/products')} style={{ flex: 1, background: '#0f1e3d', color: '#fff', border: 'none', padding: '12px', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>Gerenciar Produtos</button><button onClick={load} style={{ background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', padding: '12px 16px', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>Atualizar</button></div></div>
            <div className="dash2026-card"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={{ margin: 0 }}>Produtos recentes</h3><button onClick={() => navigate('/products')} style={{ background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', padding: '8px 12px', borderRadius: 99, fontWeight: 700, cursor: 'pointer' }}>Ver todos</button></div>{loading ? <p style={{ color: '#64748b', marginTop: 16 }}>Carregando...</p> : recentes.length === 0 ? <p style={{ color: '#64748b', marginTop: 16 }}>Nenhum produto ainda. Cadastre o primeiro.</p> : <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>{recentes.map(p => (<div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: 14 }}><div><strong>{p.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>unidade • Estoque: {p.stock ?? 0}</div></div><div style={{ textAlign: 'right' }}><strong>R$ {Number(p.price || 0).toFixed(2)}</strong><div><span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 99, background: Number(p.price) >= precoMedio ? '#fefce8' : '#f0fdf4', color: Number(p.price) >= precoMedio ? '#a16207' : '#15803d' }}>{Number(p.price) >= precoMedio ? 'Premium' : 'Oportunidade'}</span></div></div></div>))}</div>}</div>
          </div>
        </div></div>
      </div>
    </div>
  );
}
