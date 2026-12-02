import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';
export default function Ativos() {
  const [ativos, setAtivos] = useState([]);
  const [form, setForm] = useState({ nome: '', tipo: '', status: 'ativo', localizacao: '', descricao: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [view, setView] = useState('lista');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const perPage = 8;
  const handleLogout = useCallback(async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); }, [navigate]);
  const load = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/ativos'); const list = Array.isArray(data) ? data : (data?.data || []); setAtivos(list); }
    catch { try { const { data } = await api.get('/assets'); const list = Array.isArray(data) ? data : (data?.data || []); setAtivos(list); } catch { setError('Erro ao carregar ativos'); } }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, filtroStatus, filtroTipo]);
  const getId = (a) => a.id ?? a._id ?? a.uuid;
  const getNome = (a) => a.nome || a.name || a.titulo || a.title || 'Sem nome';
  const getTipo = (a) => (a.tipo || a.type || a.categoria || 'Outros');
  const normalizeStatus = (s) => { const v = String(s || 'ativo').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_'); if (['em_manutencao', 'manutencao', 'maintenance'].includes(v)) return 'manutencao'; if (['desativado', 'desativada', 'inactive', 'inativo'].includes(v)) return 'inativo'; if (['ativo', 'active', 'ativado'].includes(v)) return 'ativo'; return v; };
  const getStatus = (a) => normalizeStatus(a.status);
  const getLocal = (a) => a.localizacao || a.local || a.location || '';
  const getDescricao = (a) => a.descricao || a.description || '';
  const filtered = useMemo(() => { const term = search.toLowerCase(); let list = ativos.filter(a => getNome(a).toLowerCase().includes(term) || getDescricao(a).toLowerCase().includes(term) || getTipo(a).toLowerCase().includes(term) || getLocal(a).toLowerCase().includes(term)); if (filtroStatus !== 'todos') list = list.filter(a => getStatus(a) === filtroStatus); if (filtroTipo !== 'todos') list = list.filter(a => getTipo(a).toLowerCase() === filtroTipo.toLowerCase()); return list; }, [ativos, search, filtroStatus, filtroTipo]);
  const total = ativos.length;
  const ativosOk = ativos.filter(a => getStatus(a) === 'ativo').length;
  const manutencao = ativos.filter(a => getStatus(a) === 'manutencao').length;
  const inativos = ativos.filter(a => getStatus(a) === 'inativo').length;
  const tiposUnicos = useMemo(() => { const set = new Set(ativos.map(a => getTipo(a))); return Array.from(set); }, [ativos]);
  const tipoFaixas = useMemo(() => { const map = {}; ativos.forEach(a => { const t = getTipo(a); map[t] = (map[t] || 0) + 1; }); const arr = Object.entries(map).map(([label, val]) => ({ label, val })); const max = Math.max(1, ...arr.map(x => x.val)); return arr.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [ativos]);
  const statusFaixas = useMemo(() => { const f = [{ label: 'Ativos', val: ativosOk }, { label: 'Em manutenção', val: manutencao }, { label: 'Inativos', val: inativos }]; const max = Math.max(1, ...f.map(x => x.val)); return f.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [ativosOk, manutencao, inativos]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginados = filtered.slice((page - 1) * perPage, page * perPage);
  const toggleSelect = (id) => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const bulkDelete = async () => { if (!selected.length) return; if (!confirm(`Excluir ${selected.length}?`)) return; for (const id of selected) { try { await api.delete(`/ativos/${id}`); } catch { try { await api.delete(`/assets/${id}`); } catch {} } } setSelected([]); setPage(1); load(); };
  const duplicar = async (a) => { const payload = { name: getNome(a) + ' - copia', type: getTipo(a), status: getStatus(a), location: getLocal(a), description: getDescricao(a) }; try { try { await api.post('/ativos', payload); } catch { await api.post('/assets', payload); } load(); } catch { setError('Erro ao duplicar'); } };
  const handleSubmit = async (e) => { e.preventDefault(); if (!form.nome.trim()) return setError('Preencha o nome'); try { const payload = { name: form.nome.trim(), type: form.tipo.trim() || 'Outros', status: form.status, location: form.localizacao.trim(), description: form.descricao.trim() }; if (editingId) { try { await api.put(`/ativos/${editingId}`, payload); } catch { await api.put(`/assets/${editingId}`, payload); } setEditingId(null); } else { try { await api.post('/ativos', payload); } catch { await api.post('/assets', payload); } } setForm({ nome: '', tipo: '', status: 'ativo', localizacao: '', descricao: '' }); setError(''); load(); } catch (err) { setError(err.response?.data?.message || 'Erro ao salvar'); } };
  const mudarStatus = async (a, novoStatus) => { const payload = { name: getNome(a), type: getTipo(a), status: novoStatus, location: getLocal(a), description: getDescricao(a) }; try { try { await api.put(`/ativos/${getId(a)}`, payload); } catch { await api.put(`/assets/${getId(a)}`, payload); } load(); } catch { try { try { await api.patch(`/ativos/${getId(a)}`, { status: novoStatus }); } catch { await api.patch(`/assets/${getId(a)}`, { status: novoStatus }); } load(); } catch { setError('Erro ao mudar status'); } } };
  const remove = async (id) => { if (!confirm('Excluir?')) return; try { try { await api.delete(`/ativos/${id}`); } catch { await api.delete(`/assets/${id}`); } setSelected(prev => prev.filter(x => x !== id)); setPage(1); load(); } catch { setError('Erro ao excluir'); } };
  const startEdit = (a) => { setEditingId(getId(a)); setForm({ nome: getNome(a), tipo: getTipo(a), status: getStatus(a), localizacao: getLocal(a), descricao: getDescricao(a) }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const exportCSV = () => { const header = 'nome;tipo;status;localizacao;descricao\n'; const rows = filtered.map(a => `${getNome(a)};${getTipo(a)};${getStatus(a)};${getLocal(a)};${getDescricao(a)}`).join('\n'); const blob = new Blob([header + rows], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'ativos.csv'; a.click(); URL.revokeObjectURL(url); };
  const badgeStatus = (a) => { const s = getStatus(a); if (s === 'ativo') return <span className="badge badge-green">Ativo</span>; if (s === 'manutencao') return <span className="badge badge-yellow">Manutenção</span>; if (s === 'inativo') return <span className="badge badge-red">Inativo</span>; return <span className="badge badge-gray">{s}</span>; };
  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="app-logo">GPI<span>Gestão de Produto Integrados</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu active"><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button>
      </aside>
      <div className="app-main">
        <div className="app-topbar">
          <button className="app-hamburger" onClick={() => setMenuOpen(v => !v)}>Menu</button>
          <div><h2 style={{ margin: 0 }}>Ativos</h2><small style={{ color: '#64748b' }}>Controle de equipamentos</small></div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar no dashboard..." style={{ padding: '9px 14px', borderRadius: 99, border: '1px solid #e2e8f0', background: '#f8fafc', outline: 'none', minWidth: 220 }} />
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
            .badge-gray { background: #f1f5f9; color: #475569; }
          `}</style>
          <div className="hero2026">
            <div><h2>Ativos</h2><small>Controle de equipamentos, localização e status em tempo real</small><div style={{ marginTop: 8, display: 'flex', gap: 8 }}><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>● Sistema online</span><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>{total} ativos</span>{manutencao > 0 && <span style={{ background: '#fef9c3', color: '#92400e', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>⚠ {manutencao} em manutenção</span>}</div></div>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn-hero" style={{ background: '#fff', color: '#0f1e3d' }} onClick={() => document.getElementById('form-ativo')?.scrollIntoView({ behavior: 'smooth' })}>+ Novo Ativo</button></div>
          </div>
          {error && <div className="error-box" style={{ marginTop: 12 }}>{error}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16 }} className="gph-grid-4">
            <div className="dash2026-card" style={{ borderTop: '4px solid #2563eb', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Total ativos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{total}</div><small style={{ color: '#64748b' }}>Cadastrados</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #22c55e', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Ativos</small><div style={{ fontSize: 32, fontWeight: 800, color: '#16a34a' }}>{ativosOk}</div><small style={{ color: '#64748b' }}>Em operação</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Em manutenção</small><div style={{ fontSize: 32, fontWeight: 800, color: '#d97706' }}>{manutencao}</div><small style={{ color: '#64748b' }}>Aguardando reparo</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #ef4444', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Inativos</small><div style={{ fontSize: 32, fontWeight: 800, color: '#dc2626' }}>{inativos}</div><small style={{ color: '#64748b' }}>Fora de uso</small></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Ativos por Tipo</h3>{tipoFaixas.length === 0 ? <p style={{ fontSize: 13, color: '#64748b' }}>Sem ativos ainda.</p> : tipoFaixas.map(x => <div key={x.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${x.pct}%`, background: '#2563eb' }} /></div></div>)}</div>
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Ativos por Status</h3>{statusFaixas.map(x => <div key={x.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${x.pct}%`, background: x.label === 'Ativos' ? '#22c55e' : x.label === 'Em manutenção' ? '#f59e0b' : '#ef4444' }} /></div></div>)}</div>
          </div>
          <div className="dash2026-card" style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 99, padding: 3 }}><button onClick={() => setView('lista')} style={{ background: view === 'lista' ? '#fff' : 'transparent', color: '#0f172a', borderRadius: 99, padding: '7px 14px', boxShadow: view === 'lista' ? '0 2px 8px rgba(0,0,0,.08)' : 'none' }}>Lista</button><button onClick={() => setView('grade')} style={{ background: view === 'grade' ? '#fff' : 'transparent', color: '#0f172a', borderRadius: 99, padding: '7px 14px', boxShadow: view === 'grade' ? '0 2px 8px rgba(0,0,0,.08)' : 'none' }}>Grade</button></div>
            <span style={{ fontSize: 13 }}>{filtered.length} encontrados</span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}><button onClick={exportCSV} className="btn-cancel">Exportar CSV</button><button onClick={bulkDelete} disabled={!selected.length} className="btn-delete">Excluir selecionados ({selected.length})</button></div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }} className="gph-grid-2">
            <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} style={{ flex: 1, padding: 12, borderRadius: 12, border: '1px solid #e2e8f0', background: '#fff' }}><option value="todos">Todos status</option><option value="ativo">Ativos</option><option value="manutencao">Manutenção</option><option value="inativo">Inativos</option></select>
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} style={{ flex: 1, padding: 12, borderRadius: 12, border: '1px solid #e2e8f0', background: '#fff' }}><option value="todos">Todos tipos</option>{tiposUnicos.map(t => <option key={t} value={t}>{t}</option>)}</select>
          </div>
          <form id="form-ativo" onSubmit={handleSubmit} className="dash2026-card" style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 12px' }}>{editingId ? '✏ Editando ativo' : '➕ Novo ativo'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: 12, fontWeight: 700 }}>NOME *</label><input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} placeholder="Nome do ativo - ex: Impressora HP" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>TIPO</label><input value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} placeholder="Ex: Computador, Impressora" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>STATUS</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}><option value="ativo">Ativo</option><option value="manutencao">Manutenção</option><option value="inativo">Inativo</option></select></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>LOCALIZAÇÃO</label><input value={form.localizacao} onChange={e => setForm({ ...form, localizacao: e.target.value })} placeholder="Ex: Sala 01" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>DESCRIÇÃO</label><input value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} placeholder="Descricao" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
            </div>
            <button type="submit" style={{ width: '100%', marginTop: 14, padding: 14, border: 0, borderRadius: 12, background: editingId ? '#22c55e' : 'linear-gradient(90deg, #2563eb, #3b82f6)', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{editingId ? '💾 Salvar edição' : '➕ Criar ativo'}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ nome: '', tipo: '', status: 'ativo', localizacao: '', descricao: '' }); }} style={{ width: '100%', marginTop: 8, padding: 10, borderRadius: 10, background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', fontWeight: 700, cursor: 'pointer' }}>✕ Cancelar edição</button>}
          </form>
          {loading ? <p style={{ marginTop: 12 }}>Carregando...</p> : paginados.length === 0 ? <div className="empty-state" style={{ marginTop: 12 }}>Nenhum ativo. Crie o primeiro acima.</div> : view === 'lista' ? (
            <ul className="products-list" style={{ marginTop: 12 }}>{paginados.map(a => (
              <li key={getId(a)} className="product-item">
                <span style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}><input type="checkbox" checked={selected.includes(getId(a))} onChange={() => toggleSelect(getId(a))} style={{ marginTop: 4 }} /><span style={{ width: 44, height: 44, borderRadius: 12, background: '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800, flexShrink: 0 }}>{getNome(a).charAt(0).toUpperCase()}</span><span><strong>{getNome(a)}</strong> {badgeStatus(a)} <span className="badge badge-gray">{getTipo(a)}</span><br /><small style={{ color: '#6b7280' }}>{getDescricao(a) || 'Sem descricao'} {getLocal(a) ? `• ${getLocal(a)}` : ''}</small><br /><small style={{ color: '#94a3b8' }}>ID: {String(getId(a)).slice(0, 8)}</small></span></span>
                <div className="product-actions" style={{ flexWrap: 'wrap' }}>
                  <button onClick={() => mudarStatus(a, 'manutencao')} className="btn-cancel">Manutenção</button>
                  <button onClick={() => mudarStatus(a, 'ativo')} className="btn-cancel">Ativar</button>
                  <button onClick={() => duplicar(a)} className="btn-cancel">Duplicar</button>
                  <button onClick={() => startEdit(a)} className="btn-edit">Editar</button>
                  <button onClick={() => remove(getId(a))} className="btn-delete">Excluir</button>
                </div>
              </li>
            ))}</ul>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 12 }} className="gph-grid-2">{paginados.map(a => (
              <div key={getId(a)} className="dash2026-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ width: 44, height: 44, borderRadius: 12, background: '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800 }}>{getNome(a).charAt(0).toUpperCase()}</span><input type="checkbox" checked={selected.includes(getId(a))} onChange={() => toggleSelect(getId(a))} /></div>
                <strong>{getNome(a)}</strong>
                <div style={{ display: 'flex', gap: 6 }}>{badgeStatus(a)} <span className="badge badge-gray">{getTipo(a)}</span></div>
                <small>{getDescricao(a) || 'Sem descricao'}</small>
                <small style={{ color: '#64748b' }}>{getLocal(a) ? `Local: ${getLocal(a)}` : 'Sem localização'}</small>
                <div style={{ display: 'flex', gap: 6 }}><button onClick={() => startEdit(a)} className="btn-edit" style={{ flex: 1 }}>Editar</button><button onClick={() => duplicar(a)} className="btn-cancel" style={{ flex: 1 }}>Duplicar</button><button onClick={() => remove(getId(a))} className="btn-delete">Excluir</button></div>
              </div>
            ))}</div>
          )}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 16, background: '#fff', border: '1px solid #eef1f5', borderRadius: 14, padding: 12 }}><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-cancel">Anterior</button><span style={{ fontSize: 13 }}>Pagina {page} de {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-cancel">Proxima</button></div>
        </div></div>
      </div>
    </div>
  );
}
