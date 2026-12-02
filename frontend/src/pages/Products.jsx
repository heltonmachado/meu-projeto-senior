import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';
export default function Products() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name: '', price: '', stock: '' });
  const [editingId, setEditingId] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const handleLogout = useCallback(async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); }, [navigate]);
  const load = useCallback(async () => { try { const { data } = await api.get('/products'); const list = Array.isArray(data) ? data : (data?.data || []); setProducts(list); } catch { setProducts([]); } }, []);
  useEffect(() => { load(); }, [load]);
  const salvar = async (e) => { e.preventDefault(); if (!form.name.trim()) return alert('Digite o nome!'); const payload = { name: form.name.trim(), price: Number(form.price) || 0, stock: Number(form.stock) || 0 }; try { if (editingId) await api.put(`/products/${editingId}`, payload); else await api.post('/products', payload); } catch {} setForm({ name: '', price: '', stock: '' }); setEditingId(null); load(); };
  const startEdit = (p) => { setEditingId(p.id); setForm({ name: p.name || '', price: String(p.price ?? ''), stock: String(p.stock ?? '') }); document.getElementById('form-produto')?.scrollIntoView({ behavior: 'smooth' }); };
  const excluir = async (id) => { if (!confirm('Excluir?')) return; try { await api.delete(`/products/${id}`); } catch {} setProducts(prev => prev.filter(p => p.id !== id)); };
  const total = products.length;
  const valorTotal = products.reduce((s, p) => s + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
  const precoMedio = total ? products.reduce((s, p) => s + (Number(p.price) || 0), 0) / total : 0;
  const baixoEstoque = products.filter(p => (Number(p.stock) || 0) < 5).length;
  const filtrados = products.filter(p => (filtro === 'Todos' || (filtro === 'Baixo' ? Number(p.stock) < 5 : filtro === 'Sem' ? Number(p.stock) === 0 : true)) && (p.name || '').toLowerCase().includes(busca.toLowerCase()));
  const faixaPreco = useMemo(() => { const ate100 = products.filter(p => Number(p.price) <= 100).length; const ate500 = products.filter(p => Number(p.price) > 100 && Number(p.price) <= 500).length; const acima500 = products.filter(p => Number(p.price) > 500).length; return [{ label: 'Até R$ 100', val: ate100, color: '#3b82f6' }, { label: 'R$ 100 a 500', val: ate500, color: '#22c55e' }, { label: 'Acima R$ 500', val: acima500, color: '#f59e0b' }]; }, [products]);
  const donutBg = `conic-gradient(${faixaPreco.map((f, i) => `${f.color} ${faixaPreco.slice(0, i).reduce((s, x) => s + x.val, 0) / Math.max(1, total) * 360}deg ${(faixaPreco.slice(0, i + 1).reduce((s, x) => s + x.val, 0)) / Math.max(1, total) * 360}deg`).join(', ')})`;
  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="app-logo">GPI<span>Gestão de Produto Integrados</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu active"><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button>
      </aside>
      <div className="app-main">
        <div className="app-topbar">
          <button className="app-hamburger" onClick={() => setMenuOpen(v => !v)}>Menu</button>
          <div><h2 style={{ margin: 0 }}>Produtos</h2><small style={{ color: '#64748b' }}>Visão geral em tempo real</small></div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar no dashboard..." style={{ padding: '9px 14px', borderRadius: 99, border: '1px solid #e2e8f0', background: '#f8fafc', outline: 'none', minWidth: 220 }} />
            <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#1e2a4a,#3b82f6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>H</div>
          </div>
        </div>
        <div className="app-content"><div className="products-page">
          <style>{`
            .dash2026-card { background: #fff; border: 1px solid #eef1f5; border-radius: 20px; padding: 20px; box-shadow: 0 4px 20px rgba(15,23,42,.04); transition:.2s; }
            .dash2026-card:hover { transform: translateY(-3px); box-shadow: 0 12px 28px rgba(15,23,42,.08); }
            .hero2026 { background: linear-gradient(120deg,#0f1e3d 0%,#1e3a6e 55%,#2563eb 100%); border-radius: 24px; padding: 28px; color: #fff; position: relative; overflow: hidden; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
            .hero2026:before { content: ''; position: absolute; width: 320px; height: 320px; background: radial-gradient(circle, rgba(255,255,255,.22), transparent 70%); right: -80px; top: -120px; border-radius: 50%; }
            .hero2026:after { content: ''; position: absolute; width: 220px; height: 220px; background: radial-gradient(circle, rgba(34,197,94,.35), transparent 70%); left: -60px; bottom: -120px; border-radius: 50%; }
            .hero2026 h2 { margin: 0; font-size: 26px; position: relative; z-index: 1; }
            .hero2026 small { opacity: .85; position: relative; z-index: 1; }
            .btn-hero { position: relative; z-index: 1; padding: 10px 16px; border-radius: 99px; border: none; font-weight: 700; cursor: pointer; }
            .bar-track { height: 10px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
            .bar-fill { height: 100%; border-radius: 99px; }
          `}</style>
          <div className="hero2026">
            <div><h2>Produtos</h2><small>Acompanhe produtos, estoque e preço em um só lugar</small><div style={{ marginTop: 8, display: 'flex', gap: 8 }}><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>● Sistema online</span><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>{total} itens ativos</span></div></div>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn-hero" style={{ background: '#fff', color: '#0f1e3d' }} onClick={() => document.getElementById('form-produto')?.scrollIntoView({ behavior: 'smooth' })}>+ Novo Produto</button></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16 }} className="gph-grid-4">
            <div className="dash2026-card" style={{ borderTop: '4px solid #2563eb', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Total itens</small><div style={{ fontSize: 32, fontWeight: 800 }}>{total}</div><small style={{ color: '#64748b' }}>Cadastrados</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #22c55e', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Valor total</small><div style={{ fontSize: 32, fontWeight: 800 }}>R$ {valorTotal.toFixed(2)}</div><small style={{ color: '#64748b' }}>Soma preço x estoque</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Preço médio</small><div style={{ fontSize: 32, fontWeight: 800 }}>R$ {precoMedio.toFixed(2)}</div><small style={{ color: '#64748b' }}>Média dos preços</small></div>
            <div className="dash2026-card" style={{ borderTop: baixoEstoque > 0 ? '4px solid #ef4444' : '4px solid #22c55e', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Baixo estoque</small><div style={{ fontSize: 32, fontWeight: 800, color: baixoEstoque > 0 ? '#dc2626' : '#0f172a' }}>{baixoEstoque}</div><small style={{ color: '#64748b' }}>Abaixo de 5 unidades</small></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Produtos por Faixa de Preço</h3><div style={{ display: 'flex', gap: 18, alignItems: 'center' }}><div style={{ width: 132, height: 132, borderRadius: '50%', background: total ? donutBg : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 88, height: 88, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 24 }}>{total}</strong><small style={{ color: '#64748b' }}>total</small></div></div><div style={{ flex: 1 }}>{faixaPreco.map(f => <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: f.color, marginRight: 8 }} />{f.label}</span><strong>{f.val}</strong></div>)}</div></div></div>
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Produtos por Estoque</h3>{[{ label: 'Sem estoque', val: products.filter(p => Number(p.stock) === 0).length, color: '#ef4444' }, { label: 'Baixo (1-4)', val: products.filter(p => Number(p.stock) >= 1 && Number(p.stock) <= 4).length, color: '#f59e0b' }, { label: 'Normal (5-20)', val: products.filter(p => Number(p.stock) >= 5 && Number(p.stock) <= 20).length, color: '#3b82f6' }, { label: 'Alto (+20)', val: products.filter(p => Number(p.stock) > 20).length, color: '#22c55e' }].map(f => <div key={f.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{f.label}</span><strong>{f.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${total ? Math.round((f.val / total) * 100) : 0}%`, background: f.color }} /></div></div>)}</div>
          </div>
          <form id="form-produto" onSubmit={salvar} className="dash2026-card" style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 12px' }}>{editingId ? '✏ Editando produto' : '➕ Novo produto'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>NOME *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex: Toner HP" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>PREÇO R$</label><input value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" type="number" step="0.01" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>ESTOQUE</label><input value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="0" type="number" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
            </div>
            <button type="submit" style={{ width: '100%', marginTop: 14, padding: 14, border: 0, borderRadius: 12, background: editingId ? '#22c55e' : 'linear-gradient(90deg, #2563eb, #3b82f6)', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{editingId ? '💾 Salvar edição' : '➕ Criar produto'}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ name: '', price: '', stock: '' }); }} style={{ width: '100%', marginTop: 8, padding: 10, borderRadius: 10, background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', fontWeight: 700, cursor: 'pointer' }}>✕ Cancelar edição</button>}
          </form>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button onClick={() => setFiltro('Todos')} className={filtro === 'Todos' ? 'btn-edit' : 'btn-cancel'}>Todos</button><button onClick={() => setFiltro('Baixo')} className={filtro === 'Baixo' ? 'btn-edit' : 'btn-cancel'}>Baixo estoque</button><button onClick={() => setFiltro('Sem')} className={filtro === 'Sem' ? 'btn-edit' : 'btn-cancel'}>Sem estoque</button><span style={{ fontSize: 13, alignSelf: 'center' }}>{filtrados.length} encontrados</span></div>
          <ul className="products-list" style={{ marginTop: 12 }}>{filtrados.map(p => (
            <li key={p.id} className="product-item"><span><strong>{p.name}</strong><br /><small>Estoque: {p.stock ?? 0} | {Number(p.price) >= precoMedio ? 'Premium' : 'Oportunidade'}</small></span><div className="product-actions"><strong style={{ alignSelf: 'center' }}>R$ {Number(p.price || 0).toFixed(2)}</strong><button onClick={() => startEdit(p)} className="btn-edit">Editar</button><button onClick={() => excluir(p.id)} className="btn-delete">Excluir</button></div></li>
          ))}</ul>
          {filtrados.length === 0 && <div className="empty-state" style={{ marginTop: 12 }}>Nenhum produto. Crie o primeiro acima.</div>}
        </div></div>
      </div>
    </div>
  );
}
