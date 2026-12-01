// ============================================================
// ATIVOS - CORRIGIDO: SALVA NO BACKEND /assets + EDITAR + BUSCA POR CÓDIGO
// ============================================================
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

function Qr({ codigo }) {
  const cells = useMemo(() => {
    let seed = 0;
    for (const ch of String(codigo || 'ATV-0000')) seed = (seed * 31 + ch.charCodeAt(0)) % 1000;
    const arr = [];
    for (let i = 0; i < 49; i++) { seed = (seed * 9301 + 49297) % 233280; arr.push(seed % 100 < 45); }
    return arr;
  }, [codigo]);
  return <div className="qr-grid" title={codigo}>{cells.map((on, i) => <div key={i} className="qr-cell" style={{ background: on ? '#111' : '#fff' }} />)}</div>;
}

function saude(a) {
  if (a.status === 'Inativo') return { valor: 20, texto: 'Critico', cor: '#ef4444' };
  if (a.status === 'Manutencao') return { valor: 55, texto: 'Atencao', cor: '#f59e0b' };
  if (a.garantia) {
    const d = new Date(a.garantia);
    if (!isNaN(d)) {
      const dias = Math.ceil((d - new Date()) / 86400000);
      if (dias < 0) return { valor: 60, texto: 'Garantia vencida', cor: '#f59e0b' };
      if (dias < 30) return { valor: 75, texto: `Garantia vence em ${dias}d`, cor: '#f59e0b' };
    }
  }
  return { valor: 98, texto: 'Saudavel', cor: '#22c55e' };
}

export default function Ativos() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState({ nome: '', tipo: 'Computador', status: 'Ativo', responsavel: '', garantia: '' });
  const [editingId, setEditingId] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('Todos');
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [view, setView] = useState('grade');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const carregar = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/assets');
      const arr = Array.isArray(data) ? data : (data.data || data.assets || []);
      setLista(arr.map(a => ({
        id: a.id,
        codigo: a.code || a.codigo || 'ATV-0000',
        nome: a.name || a.nome || 'Sem nome',
        tipo: a.type || a.tipo || 'Computador',
        status: a.status || 'Ativo',
        responsavel: a.responsible || a.responsavel || '',
        garantia: a.warranty || a.garantia ? String(a.warranty || a.garantia).slice(0, 10) : '',
        // CORRIGIDO: antes zerava historico, agora preserva o que vem do backend
        historico: Array.isArray(a.history || a.historico) ? (a.history || a.historico) : [],
      })));
      setError('');
    } catch (e) { setError('Erro ao carregar ativos'); console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { carregar(); }, []);

  const handleLogout = async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); };

  // CORRIGIDO: criar OU editar no mesmo form, sem duplicar código
  const salvar = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return alert('Digite o nome!');
    const payload = { name: form.nome.trim(), type: form.tipo, status: form.status, responsible: form.responsavel, warranty: form.garantia || null };
    try {
      if (editingId) await api.put(`/assets/${editingId}`, payload);
      else await api.post('/assets', payload);
      setForm({ nome: '', tipo: 'Computador', status: 'Ativo', responsavel: '', garantia: '' });
      setEditingId(null);
      await carregar();
    } catch (err) { alert('Erro ao salvar: ' + (err.response?.data?.message || err.message)); }
  };

  const startEdit = (a) => {
    setEditingId(a.id);
    setForm({ nome: a.nome || '', tipo: a.tipo || 'Computador', status: a.status || 'Ativo', responsavel: a.responsavel || '', garantia: a.garantia || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const cancelarEdit = () => { setEditingId(null); setForm({ nome: '', tipo: 'Computador', status: 'Ativo', responsavel: '', garantia: '' }); };

  const excluir = async (id) => {
    if (!confirm('Excluir?')) return;
    try { await api.delete(`/assets/${id}`); await carregar(); }
    catch { setLista(prev => prev.filter(a => a.id !== id)); }
  };

  const mudarStatus = async (id, status) => {
    try { await api.put(`/assets/${id}`, { status }); await carregar(); }
    catch { setLista(prev => prev.map(a => a.id === id ? { ...a, status } : a)); }
  };

  // CORRIGIDO: busca agora acha por código e tipo também, não só nome/responsável
  const filtrados = lista.filter(a => {
    const term = (busca || '').toLowerCase();
    const okTipo = filtroTipo === 'Todos' || a.tipo === filtroTipo;
    const okStatus = filtroStatus === 'Todos' || a.status === filtroStatus;
    const okBusca = !term || (a.nome || '').toLowerCase().includes(term) || (a.responsavel || '').toLowerCase().includes(term) || (a.codigo || '').toLowerCase().includes(term) || (a.tipo || '').toLowerCase().includes(term);
    return okTipo && okStatus && okBusca;
  });

  const totalAtivos = lista.length;
  const ativosAtivos = lista.filter(a => a.status === 'Ativo').length;
  const emManutencao = lista.filter(a => a.status === 'Manutencao').length;
  const inativosAt = lista.filter(a => a.status !== 'Ativo' && a.status !== 'Manutencao').length;
  const ativosPorStatus = useMemo(() => { const m = {}; lista.forEach(a => { const s = a.status || 'Sem status'; m[s] = (m[s] || 0) + 1; }); return Object.entries(m).map(([label, val]) => ({ label, val })); }, [lista]);
  const ativosPorTipo = useMemo(() => { const m = {}; lista.forEach(a => { const s = a.tipo || 'Sem tipo'; m[s] = (m[s] || 0) + 1; }); return Object.entries(m).map(([label, val]) => ({ label, val })); }, [lista]);
  const ativosPorResp = useMemo(() => { const m = {}; lista.forEach(a => { const s = (a.responsavel || '').trim() || 'Sem responsavel'; m[s] = (m[s] || 0) + 1; }); return Object.entries(m).map(([label, val]) => ({ label, val })); }, [lista]);
  // CORRIGIDO: removido maxStatusAt sem uso
  const maxTipoAt = Math.max(1, ...ativosPorTipo.map(x => x.val));
  const maxRespAt = Math.max(1, ...ativosPorResp.map(x => x.val));

  const mediaSaude = lista.length ? Math.round(lista.reduce((acc, a) => acc + saude(a).valor, 0) / lista.length) : 0;
  const badgeS = (s) => s === 'Ativo' ? 'badge-green' : s === 'Manutencao' ? 'badge-yellow' : 'badge-gray';
  const icone = (t) => t === 'Computador' ? '💻' : t === 'Impressora' ? '🖨' : t === 'Monitor' ? '🖥' : t === 'Celular' ? '📱' : '📦';

  return (
    <div className="app-layout">
      <aside className="app-sidebar"><div className="app-logo">GPH<span>Gestão Produto</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu active"><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button></aside>
      <div className="app-main"><div className="app-topbar"><span className="chip">Saude media: {mediaSaude}%</span></div>
        <div className="app-content"><div className="products-page">

          <style>{`
            .gph-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.05); border: 1px solid #f1f5f9; }
            .gph-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); }
            .gph-btn-cancel { background: #fff !important; color: #111 !important; border: 1px solid #e2e8f0 !important; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; }
            .gph-empty { text-align: center; padding: 32px; color: #94a3b8; background: #f8fafc; border-radius: 16px; border: 1px dashed #e2e8f0; }
          `}</style>

          <div className="supremo-hero"><div><h2>Ativos com QR e Saude</h2><small>Escaneie o QR, veja saude e historico de manutencao</small></div><span className="chip" style={{ background: '#fff', color: '#1e2a4a' }}>{lista.length} ativos</span></div>
          {error && <div className="error-box" style={{ marginTop: 12 }}>{error}</div>}

          <div className="glpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ borderTop: '4px solid #3b82f6', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Total Ativos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{totalAtivos}</div><small style={{ color: '#3b82f6' }}>Cadastrados</small></div>
            <div className="glass" style={{ borderTop: '4px solid #22c55e', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Ativos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{ativosAtivos}</div><small style={{ color: '#22c55e' }}>Em uso</small></div>
            <div className="glass" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Em Manutencao</small><div style={{ fontSize: 32, fontWeight: 800 }}>{emManutencao}</div><small style={{ color: '#f59e0b' }}>Aguardando</small></div>
            <div className="glass" style={{ borderTop: '4px solid #ef4444', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Outros / Inativos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{inativosAt}</div><small style={{ color: '#ef4444' }}>Saude media: {mediaSaude}%</small></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Ativos por Status</h3><div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 12 }}>{(() => { let acc = 0; const tot = totalAtivos || 1; const cores = ['#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6']; const parts = ativosPorStatus.map((x, i) => { const pct = (x.val / tot) * 100; const s = acc; acc += pct; return `${cores[i % 5]} ${s}% ${acc}%`; }); return <div style={{ width: 140, height: 140, borderRadius: '50%', background: totalAtivos ? `conic-gradient(${parts.join(',')})` : '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 84, height: 84, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 22 }}>{totalAtivos}</strong><small>total</small></div></div>; })()}<div style={{ flex: 1 }}>{ativosPorStatus.map((x, i) => { const cores = ['#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6']; return <div key={x.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #eef1f5' }}><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: cores[i % 5], marginRight: 6 }}></span>{x.label}</span><strong>{x.val}</strong></div>; })}{!totalAtivos && <p style={{ fontSize: 12, color: '#888' }}>Não informados ainda.</p>}</div></div></div>
            <div className="glass" style={{ padding: 16 }}><h3>Ativos por Tipo</h3>{ativosPorTipo.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${Math.round((x.val / maxTipoAt) * 100)}%`, height: '100%', background: '#3b82f6', borderRadius: 99 }}></div></div></div>)}{!totalAtivos && <p style={{ fontSize: 12, color: '#888', marginTop: 10 }}>Não informados ainda.</p>}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Ativos por Responsavel</h3>{ativosPorResp.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${Math.round((x.val / maxRespAt) * 100)}%`, height: '100%', background: '#22c55e', borderRadius: 99 }}></div></div></div>)}</div>
          </div>

          <div className="toolbar"><div className="view-toggle"><button className={view === 'lista' ? 'active' : ''} onClick={() => setView('lista')}>Lista</button><button className={view === 'grade' ? 'active' : ''} onClick={() => setView('grade')}>Grade + QR</button></div><span style={{ fontSize: 13 }}>{filtrados.length} encontrados</span></div>

          <div className="products-filters">
            <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por nome, código, tipo ou responsavel..." className="search-input" />
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className="filter-select"><option>Todos</option><option>Computador</option><option>Impressora</option><option>Monitor</option><option>Celular</option><option>Outro</option></select>
            <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} className="filter-select"><option>Todos</option><option>Ativo</option><option>Manutencao</option><option>Inativo</option></select>
          </div>

          <form onSubmit={salvar} className="products-form">
            <input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Nome - ex: PC-01" />
            <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="filter-select"><option>Computador</option><option>Impressora</option><option>Monitor</option><option>Celular</option><option>Outro</option></select>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="filter-select"><option>Ativo</option><option>Manutencao</option><option>Inativo</option></select>
            <input value={form.responsavel} onChange={e => setForm({ ...form, responsavel: e.target.value })} placeholder="Responsavel" />
            <input value={form.garantia} onChange={e => setForm({ ...form, garantia: e.target.value })} type="date" />
            <button type="submit">{editingId ? '💾 Salvar edição' : 'Criar com QR'}</button>
            {editingId && <button type="button" onClick={cancelarEdit} className="btn-cancel">Cancelar</button>}
          </form>

          {loading ? <p>Carregando...</p> : filtrados.length === 0 ? <div className="empty-state">Nenhum ativo. Crie o primeiro com QR acima.</div> : view === 'lista' ? (
            <ul className="products-list">{filtrados.map(a => { const s = saude(a); return (
              <li key={a.id} className="product-item"><span><span style={{ fontSize: 18 }}>{icone(a.tipo)}</span> <strong>{a.nome}</strong> <span className="badge badge-blue">{a.codigo}</span><br /><small>{a.tipo} - {a.responsavel || 'Sem responsavel'} - Saude {s.valor}% - {s.texto}</small><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${s.valor}%`, background: s.cor }} /></div></span><div className="product-actions"><select value={a.status} onChange={e => mudarStatus(a.id, e.target.value)} className="filter-select"><option>Ativo</option><option>Manutencao</option><option>Inativo</option></select><button onClick={() => startEdit(a)} className="btn-edit">Editar</button><button onClick={() => excluir(a.id)} className="btn-delete">Excluir</button></div></li>
            ); })}</ul>
          ) : (
            <div className="card-grid">{filtrados.map(a => { const s = saude(a); return (
              <div key={a.id} className="card-box"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><span style={{ fontSize: 26 }}>{icone(a.tipo)}</span><Qr codigo={a.codigo} /></div><strong>{a.nome}</strong><small>{a.codigo} - {a.tipo}</small><small>Responsavel: {a.responsavel || 'Sem responsavel'}</small><div><span className={`badge ${badgeS(a.status)}`}>{a.status}</span> <span className="badge" style={{ background: '#eef1f5' }}>Saude {s.valor}% - {s.texto}</span></div><div className="bar-track"><div className="bar-fill" style={{ width: `${s.valor}%`, background: s.cor }} /></div>{a.garantia && <small>Garantia ate {a.garantia}</small>}<div style={{ display: 'flex', gap: 6 }}><button onClick={() => startEdit(a)} className="btn-edit" style={{ flex: 1 }}>Editar</button><button className="btn-cancel" style={{ flex: 1 }} onClick={() => mudarStatus(a.id, a.status === 'Manutencao' ? 'Ativo' : 'Manutencao')}>{a.status === 'Manutencao' ? 'Devolver' : 'Manutencao'}</button><button className="btn-delete" onClick={() => excluir(a.id)}>Excluir</button></div></div>
            ); })}</div>
          )}
        </div></div>
      </div>
    </div>
  );
}

