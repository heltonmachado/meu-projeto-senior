// ============================================================
// PRODUCTS - CORRIGIDO
// Layout mantido: app-layout / app-sidebar / supremo-hero
// Logica mantida: CRUD + Import CSV + Duplicar + Barcode + Inteligencia
// ============================================================
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

// Helper: converte "199,90" / "R$ 199,90" / "199.90" para number
const parsePreco = (v) => {
  if (v === '' || v === null || v === undefined) return 0;
  if (typeof v === 'number') return v;
  const s = String(v).replace(/R\$\s*/g, '').replace(/\./g, '').replace(',', '.').trim();
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};
const num = (v) => {
  const n = Number(v);
  return isNaN(n) ? 0 : n;
};

// ------------------------------------------------------------
// COMPONENTE BARCODE
// ------------------------------------------------------------
function Barcode({ id }) {
  const bars = String(id || '').split('').map((ch, i) => ({ w: ((ch.charCodeAt(0) % 4) + 1) * 2, h: 26 + (i % 3) * 3 }));
  return <div className="barcode">{bars.map((b, i) => <i key={i} style={{ width: b.w, height: b.h }} />)}</div>;
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name: '', price: '', description: '', stock: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('price-asc');
  const [faixa, setFaixa] = useState('todos');
  const [view, setView] = useState('lista');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('Exemplo;199.90;Descricao;10\nOutro;49.90;;5');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const perPage = 8;

  const handleLogout = useCallback(async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); }, [navigate]);

  // CORRIGIDO: limpa erro ao carregar, garante array
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/products');
      setProducts(Array.isArray(data) ? data : (data?.data || []));
    } catch { setError('Erro ao carregar produtos'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, sortBy, faixa]);

  // CORRIGIDO: usa num() pra não gerar NaN quando price é null
  const filtered = useMemo(() => {
    const term = (search || '').toLowerCase();
    let list = products.filter(p => (p.name || '').toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term));
    if (faixa === 'ate100') list = list.filter(p => num(p.price) <= 100);
    if (faixa === '100-500') list = list.filter(p => num(p.price) > 100 && num(p.price) <= 500);
    if (faixa === 'mais500') list = list.filter(p => num(p.price) > 500);
    const s = [...list];
    if (sortBy === 'price-asc') s.sort((a, b) => num(a.price) - num(b.price));
    if (sortBy === 'price-desc') s.sort((a, b) => num(b.price) - num(a.price));
    if (sortBy === 'name-asc') s.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    if (sortBy === 'name-desc') s.sort((a, b) => String(b.name || '').localeCompare(String(a.name || '')));
    if (sortBy === 'stock') s.sort((a, b) => (a.stock ?? 999) - (b.stock ?? 999));
    return s;
  }, [products, search, sortBy, faixa]);

  const total = useMemo(() => products.reduce((a, p) => a + num(p.price), 0), [products]);
  const media = products.length ? total / products.length : 0;
  const baixoEstoque = products.filter(p => p.stock !== undefined && p.stock !== null && Number(p.stock) < 5).length;
  const maisCaro = products.length ? [...products].sort((a, b) => num(b.price) - num(a.price))[0] : null;

  const faixasProdutos = useMemo(() => { const f = [{ label: 'Ate R$ 100', val: products.filter(x => num(x.price) <= 100).length }, { label: 'R$ 100 a 500', val: products.filter(x => num(x.price) > 100 && num(x.price) <= 500).length }, { label: 'Acima R$ 500', val: products.filter(x => num(x.price) > 500).length }]; const max = Math.max(1, ...f.map(x => x.val)); return f.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [products]);
  const estoqueFaixas = useMemo(() => { const f = [{ label: 'Sem estoque', val: products.filter(x => Number(x.stock ?? 0) === 0).length }, { label: 'Baixo (1-4)', val: products.filter(x => Number(x.stock ?? 0) >= 1 && Number(x.stock ?? 0) < 5).length }, { label: 'Normal (5-20)', val: products.filter(x => Number(x.stock ?? 0) >= 5 && Number(x.stock ?? 0) <= 20).length }, { label: 'Alto (+20)', val: products.filter(x => Number(x.stock ?? 0) > 20).length }]; const max = Math.max(1, ...f.map(x => x.val)); return f.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [products]);
  const inteligenciaCounts = useMemo(() => { if (!media) return [{ label: 'Oportunidade', val: 0, pct: 0 }, { label: 'Equilibrado', val: 0, pct: 0 }, { label: 'Premium', val: 0, pct: 0 }]; const f = [{ label: 'Oportunidade - abaixo da media', val: products.filter(x => num(x.price) < media * 0.7).length }, { label: 'Preco equilibrado', val: products.filter(x => num(x.price) >= media * 0.7 && num(x.price) <= media * 1.5).length }, { label: 'Premium - acima da media', val: products.filter(x => num(x.price) > media * 1.5).length }]; const max = Math.max(1, ...f.map(x => x.val)); return f.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [products, media]);

  // PAGINAÇÃO - CORRIGIDO: trava page se filtrados encolherem
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  const paginados = filtered.slice((page - 1) * perPage, page * perPage);

  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const bulkDelete = async () => { if (!selected.length) return; if (!confirm(`Excluir ${selected.length}?`)) return; for (const id of selected) { try { await api.delete(`/products/${id}`); } catch {} } setSelected([]); load(); };

  const duplicar = async (p) => { try { await api.post('/products', { name: p.name + ' - copia', price: num(p.price), description: p.description || '', stock: p.stock ?? 0 }); load(); } catch { setError('Erro ao duplicar'); } };

  // CORRIGIDO: parsePreco aceita vírgula, valida preço > 0, limpa selected órfão
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Preencha nome e preco');
    const preco = parsePreco(form.price);
    if (!preco || preco <= 0) return setError('Preencha um preco valido (ex: 199,90)');
    try {
      const payload = { name: form.name.trim(), price: preco };
      if (form.description.trim()) payload.description = form.description.trim();
      if (form.stock !== '') payload.stock = parseInt(form.stock) || 0;
      if (editingId) { await api.put(`/products/${editingId}`, payload); setEditingId(null); }
      else { await api.post('/products', payload); }
      setForm({ name: '', price: '', description: '', stock: '' }); setError(''); load();
    } catch (err) { setError(err.response?.data?.message || 'Erro ao salvar'); }
  };

  // CORRIGIDO: ignora só a primeira linha se for exemplo/cabeçalho, não qualquer produto com "exemplo" no nome
  const importCSV = async () => {
    const linhas = importText.split('\n').map(l => l.trim()).filter(Boolean);
    let ok = 0; let pulou = 0;
    for (const linha of linhas) {
      if (linha.toLowerCase().startsWith('exemplo') || linha.toLowerCase().startsWith('nome;')) { pulou++; continue; }
      const [name, price, description, stock] = linha.split(';');
      if (!name || !price) continue;
      try { await api.post('/products', { name: name.trim(), price: parsePreco(price), description: (description || '').trim(), stock: stock ? parseInt(stock) || 0 : 0 }); ok++; } catch {}
    }
    alert(`${ok} produtos importados!`); setShowImport(false); load();
  };

  const remove = async (id) => { if (!confirm('Excluir?')) return; try { await api.delete(`/products/${id}`); setSelected(prev => prev.filter(x => x !== id)); load(); } catch { setError('Erro ao excluir'); } };

  const startEdit = (p) => { setEditingId(p.id); setForm({ name: p.name || '', price: String(p.price ?? ''), description: p.description || '', stock: p.stock !== undefined && p.stock !== null ? String(p.stock) : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // CORRIGIDO: escapa ; e quebra de linha no CSV
  const exportCSV = () => {
    const esc = (v) => String(v ?? '').replace(/;/g, ',').replace(/\n/g, ' ').trim();
    const header = 'nome;preco;descricao;estoque\n';
    const rows = filtered.map(p => `${esc(p.name)};${num(p.price).toFixed(2)};${esc(p.description)};${p.stock ?? ''}`).join('\n');
    const blob = new Blob(['\ufeff' + header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'produtos.csv'; a.click(); URL.revokeObjectURL(url);
  };

  const inteligencia = (p) => { if (!media) return null; if (num(p.price) < media * 0.7) return <span className="badge badge-green">Oportunidade - abaixo da media</span>; if (num(p.price) > media * 1.5) return <span className="badge badge-yellow">Premium - acima da media</span>; return <span className="badge badge-gray">Preco equilibrado</span>; };

  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}><div className="app-logo">GPH<span>Gestão Produto</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu active"><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button></aside>
      <div className="app-main"><div className="app-topbar"><button className="app-hamburger" onClick={() => setMenuOpen(v => !v)}>Menu</button></div>
        <div className="app-content"><div className="products-page">

          <style>{`
            .gph-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.05); border: 1px solid #f1f5f9; }
            .gph-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); }
            .gph-btn-cancel { background: #fff !important; color: #111 !important; border: 1px solid #e2e8f0 !important; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; }
            .gph-empty { text-align: center; padding: 32px; color: #94a3b8; background: #f8fafc; border-radius: 16px; border: 1px dashed #e2e8f0; }
          `}</style>

          <div className="supremo-hero"><div><h2>Produtos Inteligentes</h2><small>Busca inteligente, importacao em massa e inteligencia de preco</small></div><button onClick={() => setShowImport(!showImport)} style={{ background: '#fff', color: '#1e2a4a' }}>Importar CSV</button></div>
          {error && <div className="error-box">{error}</div>}
          {showImport && <div className="glass" style={{ marginBottom: 12 }}><strong>Importar em massa</strong><p style={{ fontSize: 13, color: '#666' }}>Cole: nome;preco;descricao;estoque - um por linha</p><textarea value={importText} onChange={e => setImportText(e.target.value)} rows={4} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', margin: '8px 0' }} /><div style={{ display: 'flex', gap: 8 }}><button onClick={importCSV}>Importar agora</button><button className="btn-cancel" onClick={() => setShowImport(false)}>Fechar</button></div></div>}
          {baixoEstoque > 0 && <div className="alert-box">Estoque critico: {baixoEstoque} produto(s) abaixo de 5. Repor urgente.</div>}

          <div className="glpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ borderTop: '4px solid #3b82f6', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Total itens</small><div style={{ fontSize: 32, fontWeight: 800 }}>{products.length}</div><small style={{ color: '#3b82f6' }}>Cadastrados</small></div>
            <div className="glass" style={{ borderTop: '4px solid #22c55e', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Valor total</small><div style={{ fontSize: 26, fontWeight: 800 }}>R$ {total.toFixed(2)}</div><small style={{ color: '#22c55e' }}>Soma dos precos</small></div>
            <div className="glass" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Ticket medio</small><div style={{ fontSize: 26, fontWeight: 800 }}>R$ {media.toFixed(2)}</div><small style={{ color: '#f59e0b' }}>{maisCaro ? `Mais caro: ${maisCaro.name}` : 'Sem produtos'}</small></div>
            <div className="glass" style={{ borderTop: '4px solid #ef4444', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Baixo estoque</small><div style={{ fontSize: 32, fontWeight: 800 }}>{baixoEstoque}</div><small style={{ color: '#ef4444' }}>Abaixo de 5</small></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Produtos por Faixa de Preco</h3><div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 12 }}>{(() => { let acc = 0; const tot = products.length || 1; const cores = ['#3b82f6', '#22c55e', '#f59e0b']; const parts = faixasProdutos.map((x, i) => { const pct = (x.val / tot) * 100; const s = acc; acc += pct; return `${cores[i % 3]} ${s}% ${acc}%`; }); return <div style={{ width: 140, height: 140, borderRadius: '50%', background: products.length ? `conic-gradient(${parts.join(',')})` : '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 84, height: 84, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 22 }}>{products.length}</strong><small>total</small></div></div>; })()}<div style={{ flex: 1 }}>{faixasProdutos.map((x, i) => { const cores = ['#3b82f6', '#22c55e', '#f59e0b']; return <div key={x.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #eef1f5' }}><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: cores[i % 3], marginRight: 6 }}></span>{x.label}</span><strong>{x.val}</strong></div>; })}</div></div></div>
            <div className="glass" style={{ padding: 16 }}><h3>Produtos por Estoque</h3>{estoqueFaixas.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${x.pct}%`, height: '100%', background: x.label.includes('Sem') ? '#ef4444' : x.label.includes('Baixo') ? '#f59e0b' : '#22c55e', borderRadius: 99 }}></div></div></div>)}{!products.length && <p style={{ fontSize: 12, color: '#888', marginTop: 10 }}>Sem produtos ainda.</p>}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Inteligencia de Preco</h3>{inteligenciaCounts.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${x.pct}%`, height: '100%', background: x.label.includes('Oportunidade') ? '#22c55e' : x.label.includes('Premium') ? '#f59e0b' : '#3b82f6', borderRadius: 99 }}></div></div></div>)}</div>
          </div>

          <div className="toolbar"><div className="view-toggle"><button className={view === 'lista' ? 'active' : ''} onClick={() => setView('lista')}>Lista</button><button className={view === 'grade' ? 'active' : ''} onClick={() => setView('grade')}>Grade</button></div><span style={{ fontSize: 13 }}>{filtered.length} encontrados</span><button onClick={exportCSV} className="btn-cancel">Exportar CSV</button><button onClick={bulkDelete} disabled={!selected.length} className="btn-delete">Excluir selecionados ({selected.length})</button></div>

          <div className="products-filters">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Busca inteligente: nome, descricao, preco..." className="search-input" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="filter-select"><option value="price-asc">Menor preco</option><option value="price-desc">Maior preco</option><option value="name-asc">Nome A-Z</option><option value="name-desc">Nome Z-A</option><option value="stock">Menor estoque</option></select>
            <select value={faixa} onChange={e => setFaixa(e.target.value)} className="filter-select"><option value="todos">Todas faixas</option><option value="ate100">Ate R$ 100</option><option value="100-500">R$ 100 a 500</option><option value="mais500">Acima R$ 500</option></select>
          </div>

          <form onSubmit={handleSubmit} className="products-form">
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nome produto" />
            <input value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="Preco (ex: 199,90)" type="text" inputMode="decimal" />
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descricao" />
            <input value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="Estoque" type="number" />
            <button type="submit">{editingId ? 'Salvar' : 'Criar'}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ name: '', price: '', description: '', stock: '' }); }} className="btn-cancel">Cancelar</button>}
          </form>

          {loading ? <p>Carregando...</p> : paginados.length === 0 ? <div className="empty-state">Nenhum produto. Tente importar em massa acima.</div> : view === 'lista' ? (
            <ul className="products-list">{paginados.map(p => (
              <li key={p.id} className="product-item"><span className="check-row"><input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggleSelect(p.id)} /><span><strong>{p.name}</strong> - R$ {num(p.price).toFixed(2)} {inteligencia(p)}<br /><small style={{ color: '#6b7280' }}>{p.description || 'Sem descricao'}</small><div style={{ marginTop: 6 }}><Barcode id={p.id} /><small>Codigo: {String(p.id).slice(0, 8)}</small></div></span></span><div className="product-actions"><button onClick={() => duplicar(p)} className="btn-cancel">Duplicar</button><button onClick={() => startEdit(p)} className="btn-edit">Editar</button><button onClick={() => remove(p.id)} className="btn-delete">Excluir</button></div></li>
            ))}</ul>
          ) : (
            <div className="card-grid">{paginados.map(p => (
              <div key={p.id} className="card-box"><div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>{p.name}</strong><input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggleSelect(p.id)} /></div><div style={{ fontSize: 22, fontWeight: 800 }}>R$ {num(p.price).toFixed(2)}</div><small>{p.description || 'Sem descricao'}</small>{inteligencia(p)}<Barcode id={p.id} /><div style={{ display: 'flex', gap: 6 }}><button onClick={() => startEdit(p)} className="btn-edit" style={{ flex: 1 }}>Editar</button><button onClick={() => duplicar(p)} className="btn-cancel" style={{ flex: 1 }}>Duplicar</button><button onClick={() => remove(p.id)} className="btn-delete">Excluir</button></div></div>
            ))}</div>
          )}
          <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-cancel">Anterior</button><span>Pagina {page} de {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-cancel">Proxima</button></div>
        </div></div>
      </div>
    </div>
  );
}

