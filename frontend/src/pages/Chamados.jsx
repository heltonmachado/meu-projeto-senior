import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';
const TEMPLATES = [
  { titulo: 'Micro-ondas não liga', desc: 'Micro-ondas não liga ao apertar start', equipe: 'Elétrica' },
  { titulo: 'Micro-ondas não esquenta', desc: 'Micro-ondas liga mas não aquece alimento', equipe: 'Elétrica' },
  { titulo: 'TV sem imagem', desc: 'TV liga mas fica tela preta sem imagem', equipe: 'Eletrônica' },
  { titulo: 'Ventilador não gira', desc: 'Ventilador faz barulho mas não gira', equipe: 'Elétrica' },
  { titulo: 'Celular tela quebrada', desc: 'Celular com tela trincada, precisa troca', equipe: 'Celular' },
  { titulo: 'Impressora não imprime', desc: 'Impressora liga mas não imprime', equipe: 'Informática' },
];
const EQUIPES = ['Elétrica', 'Eletrônica', 'Informática', 'Celular', 'Geral'];
export default function Chamados() {
  const [chamados, setChamados] = useState([]);
  const [form, setForm] = useState({ titulo: '', descricao: '', cliente: '', telefone: '', equipe: 'Geral', prioridade: 'media', status: 'aberto' });
  const [editingId, setEditingId] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [filtroPrioridade, setFiltroPrioridade] = useState('Todas');
  const [view, setView] = useState('lista');
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOS, setModalOS] = useState(null);
  const navigate = useNavigate();
  const handleLogout = useCallback(async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); }, [navigate]);
  const detectarPrioridade = (texto) => { const t = (texto || '').toLowerCase(); if (t.includes('urgente') || t.includes('parado') || t.includes('não liga') || t.includes('nao liga') || t.includes('queimado')) return 'alta'; if (t.includes('lento') || t.includes('barulho') || t.includes('falhando')) return 'media'; return 'baixa'; };
  const detectarEquipe = (texto) => { const t = (texto || '').toLowerCase(); if (t.includes('micro-ondas') || t.includes('microondas') || t.includes('ventilador') || t.includes('geladeira')) return 'Elétrica'; if (t.includes('tv') || t.includes('televisão') || t.includes('som')) return 'Eletrônica'; if (t.includes('celular') || t.includes('tela')) return 'Celular'; if (t.includes('impressora') || t.includes('computador') || t.includes('notebook')) return 'Informática'; return 'Geral'; };
  const load = useCallback(async () => { try { const { data } = await api.get('/tickets'); const list = Array.isArray(data) ? data : (data?.data || []); setChamados(list.map(c => ({ id: c.id, titulo: c.title || c.titulo || 'Sem título', descricao: c.description || c.descricao || '', cliente: c.client || c.cliente || c.customer || '', telefone: c.phone || c.telefone || '', equipe: c.team || c.equipe || 'Geral', prioridade: c.priority || c.prioridade || 'media', status: c.status || 'aberto', createdAt: c.createdAt || c.created_at || new Date().toISOString() }))); } catch { try { const { data } = await api.get('/chamados'); const list = Array.isArray(data) ? data : (data?.data || []); setChamados(list); } catch { setChamados([]); } } }, []);
  useEffect(() => { load(); }, [load]);
  const aplicarTemplate = (tpl) => { setForm(prev => ({ ...prev, titulo: tpl.titulo, descricao: tpl.desc, equipe: tpl.equipe, prioridade: detectarPrioridade(tpl.titulo + ' ' + tpl.desc) })); };
  const salvar = async (e) => { e.preventDefault(); if (!form.titulo.trim()) return alert('Digite o título!'); const payload = { title: form.titulo.trim(), description: form.descricao, client: form.cliente, phone: form.telefone, team: form.equipe, priority: form.prioridade, status: form.status }; try { if (editingId) await api.put(`/tickets/${editingId}`, payload); else await api.post('/tickets', payload); } catch { try { if (editingId) await api.put(`/chamados/${editingId}`, payload); else await api.post('/chamados', payload); } catch {} } setForm({ titulo: '', descricao: '', cliente: '', telefone: '', equipe: 'Geral', prioridade: 'media', status: 'aberto' }); setEditingId(null); load(); };
  const startEdit = (c) => { setEditingId(c.id); setForm({ titulo: c.titulo, descricao: c.descricao, cliente: c.cliente, telefone: c.telefone, equipe: c.equipe, prioridade: c.prioridade, status: c.status }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const excluir = async (id) => { if (!confirm('Excluir chamado?')) return; try { await api.delete(`/tickets/${id}`); } catch { try { await api.delete(`/chamados/${id}`); } catch {} } setChamados(prev => prev.filter(c => c.id !== id)); };
  const mudarStatus = async (c, novo) => { const payload = { title: c.titulo, description: c.descricao, client: c.cliente, phone: c.telefone, team: c.equipe, priority: c.prioridade, status: novo }; try { await api.put(`/tickets/${c.id}`, payload); } catch { try { await api.put(`/chamados/${c.id}`, payload); } catch {} } setChamados(prev => prev.map(x => x.id === c.id ? { ...x, status: novo } : x)); };
  const total = chamados.length;
  const abertos = chamados.filter(c => c.status === 'aberto').length;
  const andamento = chamados.filter(c => c.status === 'andamento' || c.status === 'em_andamento').length;
  const concluidos = chamados.filter(c => c.status === 'concluido' || c.status === 'fechado').length;
  const altaPrioridade = chamados.filter(c => c.prioridade === 'alta').length;
  const filtrados = chamados.filter(c => (filtroStatus === 'Todos' || c.status === filtroStatus) && (filtroPrioridade === 'Todas' || c.prioridade === filtroPrioridade) && ((c.titulo || '').toLowerCase().includes(busca.toLowerCase()) || (c.cliente || '').toLowerCase().includes(busca.toLowerCase())));
  const porStatus = useMemo(() => { const arr = [{ label: 'Abertos', val: abertos, color: '#ef4444' }, { label: 'Em andamento', val: andamento, color: '#f59e0b' }, { label: 'Concluídos', val: concluidos, color: '#22c55e' }]; const max = Math.max(1, ...arr.map(x => x.val)); return arr.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [abertos, andamento, concluidos]);
  const porEquipe = useMemo(() => { const m = {}; chamados.forEach(c => { m[c.equipe] = (m[c.equipe] || 0) + 1; }); const arr = Object.entries(m).map(([label, val]) => ({ label, val })); const max = Math.max(1, ...arr.map(x => x.val)); return arr.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) })); }, [chamados]);
  const badgePrioridade = (p) => { if (p === 'alta') return <span className="badge badge-red">Alta</span>; if (p === 'media') return <span className="badge badge-yellow">Média</span>; return <span className="badge badge-green">Baixa</span>; };
  const badgeStatus = (s) => { if (s === 'aberto') return <span className="badge badge-red">Aberto</span>; if (s === 'andamento' || s === 'em_andamento') return <span className="badge badge-yellow">Andamento</span>; return <span className="badge badge-green">Concluído</span>; };
  return (
    <div className="app-layout">
      <aside className={`app-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="app-logo">GPI<span>Gestão de Produto Integrados</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu active"><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button>
      </aside>
      <div className="app-main">
        <div className="app-topbar">
          <button className="app-hamburger" onClick={() => setMenuOpen(v => !v)}>Menu</button>
          <div><h2 style={{ margin: 0 }}>Chamados</h2><small style={{ color: '#64748b' }}>Ordens de serviço e atendimento</small></div>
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
            .badge-gray { background: #f1f5f9; color: #475569; }
          `}</style>
          <div className="hero2026">
            <div><h2>Chamados</h2><small>Ordens de serviço, fila e atendimento em tempo real</small><div style={{ marginTop: 8, display: 'flex', gap: 8 }}><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>● {abertos} abertos</span><span style={{ background: 'rgba(255,255,255,.18)', padding: '4px 10px', borderRadius: 99, fontSize: 12 }}>{total} no total</span>{altaPrioridade > 0 && <span style={{ background: '#fee2e2', color: '#991b1b', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>⚠ {altaPrioridade} alta prioridade</span>}</div></div>
            <div style={{ display: 'flex', gap: 8 }}><button className="btn-hero" style={{ background: '#fff', color: '#0f1e3d' }} onClick={() => document.getElementById('form-chamado')?.scrollIntoView({ behavior: 'smooth' })}>+ Novo Chamado</button></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 16 }} className="gph-grid-4">
            <div className="dash2026-card" style={{ borderTop: '4px solid #2563eb', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Total</small><div style={{ fontSize: 32, fontWeight: 800 }}>{total}</div><small style={{ color: '#64748b' }}>Chamados</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #ef4444', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Abertos</small><div style={{ fontSize: 32, fontWeight: 800, color: '#dc2626' }}>{abertos}</div><small style={{ color: '#64748b' }}>Aguardando</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Em andamento</small><div style={{ fontSize: 32, fontWeight: 800, color: '#d97706' }}>{andamento}</div><small style={{ color: '#64748b' }}>Em atendimento</small></div>
            <div className="dash2026-card" style={{ borderTop: '4px solid #22c55e', textAlign: 'center' }}><small style={{ color: '#64748b' }}>Concluídos</small><div style={{ fontSize: 32, fontWeight: 800, color: '#16a34a' }}>{concluidos}</div><small style={{ color: '#64748b' }}>Finalizados</small></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Chamados por Status</h3>{porStatus.map(x => <div key={x.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${x.pct}%`, background: x.color }} /></div></div>)}</div>
            <div className="dash2026-card"><h3 style={{ margin: '0 0 14px' }}>Chamados por Equipe</h3>{porEquipe.length === 0 ? <p style={{ fontSize: 13, color: '#64748b' }}>Sem chamados ainda.</p> : porEquipe.map(x => <div key={x.label} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div className="bar-track" style={{ marginTop: 6 }}><div className="bar-fill" style={{ width: `${x.pct}%`, background: '#2563eb' }} /></div></div>)}</div>
          </div>
          <div className="dash2026-card" style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 8px' }}>⚡ Criar rápido com modelo</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{TEMPLATES.map(t => <button key={t.titulo} onClick={() => aplicarTemplate(t)} className="btn-cancel" style={{ fontSize: 12 }}>{t.titulo}</button>)}</div>
          </div>
          <form id="form-chamado" onSubmit={salvar} className="dash2026-card" style={{ marginTop: 12 }}>
            <h3 style={{ margin: '0 0 12px' }}>{editingId ? '✏ Editando chamado' : '➕ Novo chamado'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: 12, fontWeight: 700 }}>TÍTULO *</label><input value={form.titulo} onChange={e => { const v = e.target.value; setForm({ ...form, titulo: v, prioridade: detectarPrioridade(v), equipe: detectarEquipe(v) }); }} placeholder="Ex: Micro-ondas não liga" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: 12, fontWeight: 700 }}>DESCRIÇÃO</label><textarea value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} placeholder="Descreva o defeito..." rows={3} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>CLIENTE</label><input value={form.cliente} onChange={e => setForm({ ...form, cliente: e.target.value })} placeholder="Nome do cliente" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>TELEFONE</label><input value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} placeholder="(91) 99999-0000" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>EQUIPE</label><select value={form.equipe} onChange={e => setForm({ ...form, equipe: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}>{EQUIPES.map(eq => <option key={eq} value={eq}>{eq}</option>)}</select></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>PRIORIDADE</label><select value={form.prioridade} onChange={e => setForm({ ...form, prioridade: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}><option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option></select></div>
              <div><label style={{ fontSize: 12, fontWeight: 700 }}>STATUS</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}><option value="aberto">Aberto</option><option value="andamento">Em andamento</option><option value="concluido">Concluído</option></select></div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}><span style={{ fontSize: 12, color: '#64748b' }}>Prioridade e equipe são detectadas automaticamente pelo título, mas você pode mudar.</span></div>
            </div>
            <button type="submit" style={{ width: '100%', marginTop: 14, padding: 14, border: 0, borderRadius: 12, background: editingId ? '#22c55e' : 'linear-gradient(90deg, #2563eb, #3b82f6)', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{editingId ? '💾 Salvar edição' : '➕ Criar chamado'}</button>
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ titulo: '', descricao: '', cliente: '', telefone: '', equipe: 'Geral', prioridade: 'media', status: 'aberto' }); }} style={{ width: '100%', marginTop: 8, padding: 10, borderRadius: 10, background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', fontWeight: 700, cursor: 'pointer' }}>✕ Cancelar edição</button>}
          </form>
          <div className="dash2026-card" style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 99, padding: 3 }}><button onClick={() => setView('lista')} style={{ background: view === 'lista' ? '#fff' : 'transparent', color: '#0f172a', borderRadius: 99, padding: '7px 14px', boxShadow: view === 'lista' ? '0 2px 8px rgba(0,0,0,.08)' : 'none' }}>Lista</button><button onClick={() => setView('kanban')} style={{ background: view === 'kanban' ? '#fff' : 'transparent', color: '#0f172a', borderRadius: 99, padding: '7px 14px', boxShadow: view === 'kanban' ? '0 2px 8px rgba(0,0,0,.08)' : 'none' }}>Kanban</button></div>
            <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} style={{ padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff' }}><option value="Todos">Todos status</option><option value="aberto">Aberto</option><option value="andamento">Andamento</option><option value="concluido">Concluído</option></select>
            <select value={filtroPrioridade} onChange={e => setFiltroPrioridade(e.target.value)} style={{ padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff' }}><option value="Todas">Todas prioridades</option><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>
            <span style={{ fontSize: 13 }}>{filtrados.length} encontrados</span>
          </div>
          {filtrados.length === 0 ? <div className="empty-state" style={{ marginTop: 12 }}>Nenhum chamado. Crie o primeiro acima.</div> : view === 'lista' ? (
            <ul className="products-list" style={{ marginTop: 12 }}>{filtrados.map(c => (
              <li key={c.id} className="product-item">
                <span><strong>{c.titulo}</strong> {badgeStatus(c.status)} {badgePrioridade(c.prioridade)} <span className="badge badge-gray">{c.equipe}</span><br /><small style={{ color: '#6b7280' }}>{c.descricao || 'Sem descrição'} {c.cliente ? `• ${c.cliente}` : ''} {c.telefone ? `• ${c.telefone}` : ''}</small></span>
                <div className="product-actions" style={{ flexWrap: 'wrap' }}>
                  <button onClick={() => setModalOS(c)} className="btn-cancel">Ver OS</button>
                  <button onClick={() => mudarStatus(c, 'andamento')} className="btn-cancel">Iniciar</button>
                  <button onClick={() => mudarStatus(c, 'concluido')} className="btn-cancel">Concluir</button>
                  <button onClick={() => startEdit(c)} className="btn-edit">Editar</button>
                  <button onClick={() => excluir(c.id)} className="btn-delete">Excluir</button>
                </div>
              </li>
            ))}</ul>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 12 }} className="gph-grid-2">
              {[{ key: 'aberto', label: 'Aberto' }, { key: 'andamento', label: 'Em andamento' }, { key: 'concluido', label: 'Concluído' }].map(col => (
                <div key={col.key} className="dash2026-card"><h4 style={{ margin: '0 0 12px' }}>{col.label} ({filtrados.filter(c => c.status === col.key).length})</h4>{filtrados.filter(c => c.status === col.key).map(c => <div key={c.id} style={{ background: '#f8fafc', border: '1px solid #eef1f5', borderRadius: 12, padding: 12, marginBottom: 8 }}><strong style={{ fontSize: 13 }}>{c.titulo}</strong><div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{badgePrioridade(c.prioridade)} <span className="badge badge-gray">{c.equipe}</span></div><small style={{ color: '#64748b' }}>{c.cliente || 'Sem cliente'}</small><div style={{ display: 'flex', gap: 6, marginTop: 8 }}><button onClick={() => setModalOS(c)} className="btn-cancel" style={{ flex: 1, fontSize: 12 }}>Ver OS</button><button onClick={() => startEdit(c)} className="btn-edit" style={{ flex: 1, fontSize: 12 }}>Editar</button></div></div>)}</div>
              ))}
            </div>
          )}
          {modalOS && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }} onClick={() => setModalOS(null)}>
              <div className="dash2026-card" style={{ maxWidth: 480, width: '100%', position: 'relative' }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={{ margin: 0 }}>Ordem de Serviço #{String(modalOS.id).slice(0, 8)}</h3><button onClick={() => setModalOS(null)} className="btn-cancel">✕</button></div>
                <div style={{ marginTop: 12, fontSize: 14, lineHeight: 1.7 }}><p><strong>Título:</strong> {modalOS.titulo}</p><p><strong>Cliente:</strong> {modalOS.cliente || 'Não informado'}</p><p><strong>Telefone:</strong> {modalOS.telefone || 'Não informado'}</p><p><strong>Descrição:</strong> {modalOS.descricao || 'Sem descrição'}</p><p><strong>Equipe:</strong> {modalOS.equipe}</p><p><strong>Prioridade:</strong> {modalOS.prioridade}</p><p><strong>Status:</strong> {modalOS.status}</p></div>
                <button onClick={() => window.print()} style={{ width: '100%', marginTop: 12, padding: 12, borderRadius: 12, background: '#2563eb', color: '#fff', border: 0, fontWeight: 800, cursor: 'pointer' }}>🖨 Imprimir OS</button>
              </div>
            </div>
          )}
        </div></div>
      </div>
    </div>
  );
}
