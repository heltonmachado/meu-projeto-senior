// ============================================================
// CHAMADOS COMPLETO - CORRIGIDO
// Ativo + Cliente + Historico + OS editável + Fechamento com solução
// ============================================================
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

const TEMPLATES = [
  { titulo: 'Impressora nao imprime', descricao: 'Impressora parou, luz piscando, fila travada', prioridade: 'Alta' },
  { titulo: 'Computador lento', descricao: 'PC travando, demora para abrir programas', prioridade: 'Media' },
  { titulo: 'Internet caiu', descricao: 'Sem conexao, roteador com luz vermelha', prioridade: 'Alta' },
  { titulo: 'Troca de toner', descricao: 'Toner acabando, impressao fraca', prioridade: 'Baixa' },
  { titulo: 'Micro-ondas nao esquenta', descricao: 'Micro-ondas liga mas nao esquenta', prioridade: 'Alta' },
];

function detectarPrioridade(texto) {
  const t = (texto || '').toLowerCase();
  if (t.includes('urgente') || t.includes('parou') || t.includes('quebrou') || t.includes('caiu') || t.includes('nao liga') || t.includes('nao esquenta')) return 'Alta';
  if (t.includes('lento') || t.includes('trava') || t.includes('fraca')) return 'Media';
  return 'Baixa';
}
function detectarEquipe(titulo) {
  const t = (titulo || '').toLowerCase();
  if (t.includes('impressora') || t.includes('toner')) return 'Equipe Impressao';
  if (t.includes('internet') || t.includes('rede') || t.includes('wifi')) return 'Equipe Rede';
  if (t.includes('micro-ondas') || t.includes('microondas')) return 'Equipe Micro-ondas';
  if (t.includes('computador') || t.includes('pc') || t.includes('notebook')) return 'Equipe Suporte';
  return 'Geral';
}
// CORRIGIDO: aceita "120,00" / "R$ 120,00"
const parseValor = (v) => {
  if (v === '' || v === null || v === undefined) return 0;
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v).replace(/R\$\s*/g, '').replace(/\./g, '').replace(',', '.').trim());
  return isNaN(n) ? 0 : n;
};
const normStatus = (s) => (s === 'Em Atendimento' ? 'Em Atendimento' : s || 'Aberto');
const asHistorico = (h) => {
  if (Array.isArray(h)) return h;
  if (typeof h === 'string' && h.trim()) return [h];
  return [];
};

export default function Chamados() {
  const [lista, setLista] = useState([]);
  const [ativos, setAtivos] = useState([]);
  const [form, setForm] = useState({ titulo: '', descricao: '', cliente: '', telefone: '', ativoId: '', ativoNome: '', prioridade: 'Media', status: 'Aberto', atribuidoPara: '' });
  const [editingId, setEditingId] = useState(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [view, setView] = useState('kanban');
  const [fechando, setFechando] = useState(null);
  const [solucao, setSolucao] = useState('');
  const [valor, setValor] = useState('');
  const [comentario, setComentario] = useState('');
  const [detalheId, setDetalheId] = useState(null);
  const [osPrint, setOsPrint] = useState(null);
  const [editandoOS, setEditandoOS] = useState(false);
  const navigate = useNavigate();

  const carregar = async () => {
    try {
      const { data } = await api.get('/tickets');
      const arr = Array.isArray(data) ? data : (data.data || []);
      setLista(arr.map(c => ({
        id: c.id,
        titulo: c.title || c.titulo || 'Sem titulo',
        descricao: c.description || c.descricao || '',
        cliente: c.client || c.cliente || '',
        telefone: c.phone || c.telefone || '',
        ativoId: c.assetId || c.ativoId || '',
        ativoNome: c.assetName || c.ativoNome || c.asset || '',
        prioridade: c.priority || c.prioridade || 'Media',
        status: normStatus(c.status || 'Aberto'),
        equipe: c.team || c.equipe || 'Geral',
        atribuidoPara: c.assignedTo || c.atribuidoPara || c.responsible || '',
        solucao: c.solution || c.solucao || '',
        valor: c.value ?? c.valor ?? '',
        criado: c.createdAt ? new Date(c.createdAt).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR'),
        criadoEm: c.createdAt ? new Date(c.createdAt).getTime() : Date.now(),
        historico: asHistorico(c.history || c.historico).length ? asHistorico(c.history || c.historico) : [`Criado em ${new Date().toLocaleDateString('pt-BR')}`],
      })));
    } catch (e) { console.error(e); }
  };
  const carregarAtivos = async () => {
    try {
      const { data } = await api.get('/assets');
      const arr = Array.isArray(data) ? data : (data.data || []);
      setAtivos(arr.map(a => ({ id: a.id, nome: a.name || a.nome, codigo: a.code || a.codigo })));
    } catch {}
  };
  useEffect(() => { carregar(); carregarAtivos(); }, []);

  const handleLogout = async () => { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('accessToken'); navigate('/login', { replace: true }); };
  const usarTemplate = (tpl) => setForm({ ...form, titulo: tpl.titulo, descricao: tpl.descricao, prioridade: tpl.prioridade });

  // SALVAR - CORRIGIDO: não duplica local + carregar, se API falhar mantém local sem apagar
  const salvar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) return alert('Digite o titulo!');
    const equipe = detectarEquipe(form.titulo);
    const ativoSel = ativos.find(a => String(a.id) === String(form.ativoId));
    const payload = {
      title: form.titulo.trim(),
      description: form.descricao,
      priority: form.prioridade,
      status: form.status,
      team: equipe,
      assignedTo: form.atribuidoPara,
      client: form.cliente,
      phone: form.telefone,
      assetId: form.ativoId || null,
      assetName: ativoSel ? `${ativoSel.nome} (${ativoSel.codigo})` : form.ativoNome,
    };
    try {
      if (editingId) await api.put(`/tickets/${editingId}`, payload);
      else await api.post('/tickets', payload);
      await carregar();
    } catch (err) {
      // Fallback local só se API falhar - e NÃO chama carregar() pra não apagar
      if (editingId) setLista(prev => prev.map(c => c.id === editingId ? { ...c, titulo: payload.title, descricao: payload.description, cliente: payload.client, telefone: payload.phone, ativoNome: payload.assetName, prioridade: payload.priority, status: payload.status, equipe: payload.team, historico: [...(c.historico || []), `Editado em ${new Date().toLocaleDateString('pt-BR')}`] } : c));
      else setLista(prev => [{ id: Date.now(), titulo: payload.title, descricao: payload.description, cliente: payload.client, telefone: payload.phone, ativoNome: payload.assetName, prioridade: payload.priority, status: payload.status, equipe: payload.team, criado: new Date().toLocaleDateString('pt-BR'), criadoEm: Date.now(), historico: [`Criado em ${new Date().toLocaleDateString('pt-BR')}`] }, ...prev]);
    }
    setForm({ titulo: '', descricao: '', cliente: '', telefone: '', ativoId: '', ativoNome: '', prioridade: 'Media', status: 'Aberto', atribuidoPara: '' });
    setEditingId(null);
  };

  // CORRIGIDO: um só caminho de edição - formulário do topo, sem duplicar inline
  const startEdit = (c) => {
    setEditingId(c.id);
    setForm({ titulo: c.titulo, descricao: c.descricao || '', cliente: c.cliente || '', telefone: c.telefone || '', ativoId: c.ativoId || '', ativoNome: c.ativoNome || '', prioridade: c.prioridade, status: c.status, atribuidoPara: c.atribuidoPara || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // MOVER - CORRIGIDO: ir pra Fechado abre o modal de solução, não fecha direto
  const mover = async (id, status) => {
    if (status === 'Fechado') {
      const c0 = lista.find(x => String(x.id) === String(id));
      setFechando(id);
      setSolucao(c0?.solucao || '');
      setValor(c0?.valor ? String(c0.valor) : '');
      return;
    }
    try { await api.put(`/tickets/${id}`, { status }); } catch {}
    setLista(prev => prev.map(c => c.id === id ? { ...c, status, historico: [...(c.historico || []), `Status -> ${status} em ${new Date().toLocaleDateString('pt-BR')}`] } : c));
  };

  const confirmarFechamento = async () => {
    if (!solucao.trim()) return alert('Digite a solucao!');
    const valNum = parseValor(valor);
    try { await api.put(`/tickets/${fechando}`, { status: 'Fechado', solution: solucao, value: valNum }); } catch {}
    setLista(prev => prev.map(c => c.id === fechando ? { ...c, status: 'Fechado', solucao, valor: valNum, historico: [...(c.historico || []), `Fechado em ${new Date().toLocaleDateString('pt-BR')} - Solucao: ${solucao} - Valor: R$ ${valNum}`] } : c));
    // Se a OS estiver aberta, atualiza ela também
    if (osPrint && String(osPrint.id) === String(fechando)) setOsPrint(prev => ({ ...prev, status: 'Fechado', solucao, valor: valNum }));
    setFechando(null); setSolucao(''); setValor('');
  };

  const excluir = async (id) => { if (!confirm('Excluir?')) return; try { await api.delete(`/tickets/${id}`); } catch {} setLista(prev => prev.filter(c => c.id !== id)); };
  const atribuir = async (id, nome) => { try { await api.put(`/tickets/${id}`, { assignedTo: nome }); } catch {} setLista(prev => prev.map(c => c.id === id ? { ...c, atribuidoPara: nome } : c)); };

  // CORRIGIDO: comentário salva na API, não some no refresh
  const addComentario = async (id) => {
    if (!comentario.trim()) return;
    const texto = `${new Date().toLocaleDateString('pt-BR')} - ${comentario}`;
    setLista(prev => prev.map(c => c.id === id ? { ...c, historico: [...(c.historico || []), texto] } : c));
    setComentario('');
    try {
      const c = lista.find(x => x.id === id);
      await api.put(`/tickets/${id}`, { history: [...(c?.historico || []), texto] });
    } catch {}
  };

  // CORRIGIDO: OS editável de verdade + Salvar persiste na API
  const salvarOS = async () => {
    if (!osPrint) return;
    const payload = {
      title: osPrint.titulo,
      description: osPrint.descricao,
      client: osPrint.cliente,
      phone: osPrint.telefone,
      assetName: osPrint.ativoNome,
      assignedTo: osPrint.atribuidoPara,
      solution: osPrint.solucao,
      value: parseValor(osPrint.valor),
    };
    try { await api.put(`/tickets/${osPrint.id}`, payload); } catch {}
    setLista(prev => prev.map(c => c.id === osPrint.id ? { ...c, ...osPrint, valor: parseValor(osPrint.valor) } : c));
    setEditandoOS(false);
  };

  const sla = (c) => { if (c.status === 'Fechado') return 'Concluido'; const dias = Math.floor((Date.now() - (Number(c.criadoEm) || Date.now())) / 86400000); if (dias > 2) return `Atrasado ${dias}d`; if (dias === 0) return 'Hoje'; return `${dias}d aberto`; };

  const filtrados = lista.filter(c => (filtro === 'Todos' || c.status === filtro) && ((c.titulo || '').toLowerCase().includes(busca.toLowerCase()) || (c.cliente || '').toLowerCase().includes(busca.toLowerCase()) || (c.ativoNome || '').toLowerCase().includes(busca.toLowerCase())));

  const totalChamados = lista.length;
  const abertosCh = lista.filter(c => c.status === 'Aberto').length;
  const emAtendCh = lista.filter(c => c.status === 'Em Atendimento').length;
  const fechadosCh = lista.filter(c => c.status === 'Fechado').length;
  const taxaCh = totalChamados ? Math.round((fechadosCh / totalChamados) * 100) : 0;
  const chamadosPorEquipe = useMemo(() => { const m = {}; lista.forEach(c => { const s = c.equipe || 'Geral'; m[s] = (m[s] || 0) + 1; }); return Object.entries(m).map(([label, val]) => ({ label, val })); }, [lista]);

  const badgeP = (p) => p === 'Alta' ? 'badge-red' : p === 'Media' ? 'badge-yellow' : 'badge-blue';
  const badgeS = (s) => s === 'Aberto' ? 'badge-red' : s === 'Em Atendimento' ? 'badge-yellow' : 'badge-green';
  const colunas = ['Aberto', 'Em Atendimento', 'Fechado'];
  const colunasVisiveis = filtro === 'Todos' ? colunas : colunas.filter(c => c === filtro);
  // CORRIGIDO: não imprime sozinho, só abre a OS pra editar / imprimir quando clicar
  const imprimirOS = (c) => { setOsPrint(c); setEditandoOS(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const inputOS = { width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 15, fontWeight: 700, boxSizing: 'border-box' };

  return (
    <div className="app-layout">
      <aside className="app-sidebar"><div className="app-logo">GPH<span>Gestão Produto</span></div>
        <button className="app-menu" onClick={() => navigate('/dashboard')}><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu active"><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button></aside>
      <div className="app-main"><div className="app-topbar"><span className="chip pulse">Chamados + Ativo + Cliente + OS</span></div>
        <div className="app-content"><div className="products-page">

          <style>{`
            .gph-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.05); border: 1px solid #f1f5f9; }
            .gph-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); }
            .gph-btn-cancel { background: #fff !important; color: #111 !important; border: 1px solid #e2e8f0 !important; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; }
            .gph-empty { text-align: center; padding: 32px; color: #94a3b8; background: #f8fafc; border-radius: 16px; border: 1px dashed #e2e8f0; }
            @media print {
              body * { visibility: hidden; }
              .os-print, .os-print * { visibility: visible; }
              .os-print { position: absolute; top: 0; left: 0; width: 100%; box-shadow: none !important; border: none !important; }
              .no-print { display: none !important; }
            }
            .card-resumo { transition: .2s; }
            .card-resumo:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08) !important; }
            .modelo-btn { transition: .2s; }
            .modelo-btn:hover { background: #2563eb !important; color: #fff !important; border-color: #2563eb !important; transform: translateY(-1px); }
          `}</style>

          {/* AREA DA OS - EDITÁVEL DIRETO NO CAMPO */}
          {osPrint && (
            <div className="os-print" style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,.08)', border: '1px solid #e2e8f0', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #0f172a', paddingBottom: 12 }}>
                <div><div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 1 }}>ASSISTECH</div><div style={{ fontSize: 12, color: '#64748b' }}>Assistência Técnica • Belém - PA • WhatsApp (91) 98599-5059</div><div style={{ fontSize: 11, color: '#94a3b8' }}>Microwave • TV • Ventilador • Celular</div></div>
                <div style={{ textAlign: 'right' }}><div style={{ fontSize: 11, color: '#64748b', letterSpacing: 1 }}>ORDEM DE SERVIÇO</div><div style={{ fontSize: 22, fontWeight: 900 }}>OS #{String(osPrint.id || '').slice(-4).toUpperCase() || '0000'}</div><span style={{ background: osPrint.status === 'Fechado' ? '#dcfce7' : '#fef9c3', color: osPrint.status === 'Fechado' ? '#166534' : '#854d0e', padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>{osPrint.status === 'Fechado' ? '✅ CONCLUÍDO' : osPrint.status || 'ABERTO'}</span></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, marginTop: 14, border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: 12, borderBottom: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>CLIENTE</small>{editandoOS ? <input value={osPrint.cliente || ''} onChange={e => setOsPrint({ ...osPrint, cliente: e.target.value })} style={inputOS} placeholder="Cliente" /> : <div style={{ fontWeight: 700 }}>{osPrint.cliente || 'Não informado'}</div>}</div>
                <div style={{ padding: 12, borderBottom: '1px solid #f1f5f9' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>TELEFONE / WHATSAPP</small>{editandoOS ? <input value={osPrint.telefone || ''} onChange={e => setOsPrint({ ...osPrint, telefone: e.target.value })} style={inputOS} placeholder="(91) 99999-0000" /> : <div style={{ fontWeight: 700 }}>{osPrint.telefone || 'Não informado'}</div>}</div>
                <div style={{ padding: 12, borderBottom: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>ATIVO / APARELHO</small>{editandoOS ? <input value={osPrint.ativoNome || ''} onChange={e => setOsPrint({ ...osPrint, ativoNome: e.target.value })} style={inputOS} placeholder="Ativo / Aparelho" /> : <div style={{ fontWeight: 700 }}>{osPrint.ativoNome || 'Não informado'}</div>}</div>
                <div style={{ padding: 12, borderBottom: '1px solid #f1f5f9' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>DATA</small><div style={{ fontWeight: 700 }}>{osPrint.criado || new Date().toLocaleDateString('pt-BR')}</div></div>
                <div style={{ padding: 12, borderRight: '1px solid #f1f5f9' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>EQUIPE / TÉCNICO</small>{editandoOS ? <input value={osPrint.atribuidoPara || ''} onChange={e => setOsPrint({ ...osPrint, atribuidoPara: e.target.value })} style={inputOS} placeholder="Técnico" /> : <div style={{ fontWeight: 700 }}>{osPrint.atribuidoPara || osPrint.equipe || 'Equipe Suporte'}</div>}</div>
                <div style={{ padding: 12 }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>PRIORIDADE</small>{editandoOS ? <select value={osPrint.prioridade || 'Media'} onChange={e => setOsPrint({ ...osPrint, prioridade: e.target.value })} style={inputOS}><option>Baixa</option><option>Media</option><option>Alta</option></select> : <div><span style={{ background: osPrint.prioridade === 'Alta' ? '#fee2e2' : osPrint.prioridade === 'Media' ? '#fef9c3' : '#dcfce7', color: osPrint.prioridade === 'Alta' ? '#991b1b' : osPrint.prioridade === 'Media' ? '#854d0e' : '#166534', padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>{osPrint.prioridade || 'Média'}</span></div>}</div>
                <div style={{ gridColumn: 'span 2', padding: 12, background: '#f8fafc' }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>PROBLEMA RELATADO</small>{editandoOS ? <><input value={osPrint.titulo || ''} onChange={e => setOsPrint({ ...osPrint, titulo: e.target.value })} style={{ ...inputOS, marginTop: 4 }} placeholder="Título" /><textarea value={osPrint.descricao || ''} onChange={e => setOsPrint({ ...osPrint, descricao: e.target.value })} style={{ ...inputOS, marginTop: 6, minHeight: 50 }} placeholder="Descrição" /></> : <div style={{ fontWeight: 700, marginTop: 2 }}>{osPrint.titulo || 'Sem título'}{osPrint.descricao ? ` - ${osPrint.descricao}` : ''}</div>}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12, marginTop: 12 }}>
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 12 }}><small style={{ color: '#166534', fontSize: 11, fontWeight: 700 }}>✅ SOLUÇÃO EXECUTADA</small>{editandoOS ? <textarea value={osPrint.solucao || ''} onChange={e => setOsPrint({ ...osPrint, solucao: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #bbf7d0', fontSize: 14, minHeight: 60, boxSizing: 'border-box', marginTop: 4 }} placeholder="Solução executada" /> : <div style={{ fontWeight: 600, marginTop: 4 }}>{osPrint.solucao || 'Serviço executado e testado. Aparelho entregue funcionando.'}</div>}</div>
                <div style={{ background: '#0f172a', borderRadius: 12, padding: 12, color: '#fff', textAlign: 'center' }}><small style={{ fontSize: 11, color: '#94a3b8' }}>VALOR TOTAL</small>{editandoOS ? <input value={osPrint.valor ?? ''} onChange={e => setOsPrint({ ...osPrint, valor: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #334155', background: '#1e293b', color: '#fff', fontSize: 18, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box', marginTop: 4 }} placeholder="120,00" /> : <div style={{ fontSize: 22, fontWeight: 900 }}>{parseValor(osPrint.valor) > 0 ? `R$ ${parseValor(osPrint.valor).toFixed(2).replace('.', ',')}` : 'A definir'}</div>}<small style={{ fontSize: 11, color: '#94a3b8' }}>{parseValor(osPrint.valor) > 0 ? '50% entrada + 50% entrega' : 'Orçamento sem valor'}</small></div>
              </div>
              <div style={{ marginTop: 12 }}><small style={{ color: '#64748b', fontSize: 11, fontWeight: 700 }}>HISTÓRICO</small>{(osPrint.historico || []).map((h, i) => <div key={i} style={{ fontSize: 12, color: '#334155', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>• {h}</div>)}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 40, marginTop: 28 }}>
                <div style={{ flex: 1, textAlign: 'center' }}><div style={{ borderTop: '1px solid #0f172a', paddingTop: 6, fontSize: 12, fontWeight: 700 }}>Técnico - Assistech</div><small style={{ color: '#94a3b8' }}>Assinatura</small></div>
                <div style={{ flex: 1, textAlign: 'center' }}><div style={{ borderTop: '1px solid #0f172a', paddingTop: 6, fontSize: 12, fontWeight: 700 }}>{osPrint.cliente || 'Cliente'}</div><small style={{ color: '#94a3b8' }}>Assinatura - Recebi o aparelho funcionando</small></div>
              </div>
              <div style={{ marginTop: 16, background: '#f8fafc', padding: 10, borderRadius: 10, fontSize: 11, color: '#64748b', textAlign: 'center' }}>Garantia de 90 dias para o serviço executado • Este documento vale como comprovante de entrega • Assistech - Belém / PA</div>
              <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                <button onClick={() => window.print()} style={{ background: '#0f172a', color: '#fff', border: 0, padding: '10px 18px', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>🖨 Imprimir OS</button>
                <button onClick={() => { if (editandoOS) salvarOS(); else setEditandoOS(true); }} style={{ background: editandoOS ? '#22c55e' : '#fff', color: editandoOS ? '#fff' : '#0f172a', border: '1px solid #e2e8f0', padding: '10px 18px', borderRadius: 10, fontWeight: 700, fontSize: 14, fontFamily: 'Inter, system-ui, sans-serif', cursor: 'pointer' }}>{editandoOS ? '💾 Salvar' : '✏️ Editar'}</button>
                {editandoOS && <button onClick={() => { setEditandoOS(false); carregar(); }} style={{ background: '#fff', color: '#111', border: '1px solid #e2e8f0', padding: '10px 18px', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>Cancelar</button>}
                <button onClick={() => { setOsPrint(null); setEditandoOS(false); }} style={{ background: '#fff', color: '#dc2626', border: '1px solid #e2e8f0', padding: '10px 18px', borderRadius: 10, fontWeight: 700, fontSize: 14, fontFamily: 'Inter, system-ui, sans-serif', cursor: 'pointer' }}>Fechar OS</button>
              </div>
            </div>
          )}

          <div className="supremo-hero"><div><h2>Chamados Completos</h2><small>Ativo + Cliente + Historico + Solucao + OS</small></div><span className="chip" style={{ background: '#fff', color: '#1e2a4a' }}>{lista.filter(c => c.status !== 'Fechado').length} em aberto</span></div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 12 }}>
            <div onClick={() => setFiltro('Todos')} style={{ background: '#fff', borderRadius: 16, padding: 16, textAlign: 'center', cursor: 'pointer', borderTop: '4px solid #2563eb', boxShadow: filtro === 'Todos' ? '0 0 0 2px #2563eb' : '0 4px 14px rgba(0,0,0,.05)' }}><div style={{ fontSize: 22 }}>📋</div><small style={{ color: '#64748b' }}>Total Chamados</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>{totalChamados}</div><small style={{ color: '#2563eb', fontWeight: 700 }}>Todos • Clique p/ ver</small></div>
            <div onClick={() => setFiltro(filtro === 'Aberto' ? 'Todos' : 'Aberto')} style={{ background: '#fff', borderRadius: 16, padding: 16, textAlign: 'center', cursor: 'pointer', borderTop: '4px solid #ef4444', boxShadow: filtro === 'Aberto' ? '0 0 0 2px #ef4444' : '0 4px 14px rgba(0,0,0,.05)' }}><div style={{ fontSize: 22 }}>🔴</div><small style={{ color: '#64748b' }}>Abertos</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>{abertosCh}</div><small style={{ color: '#ef4444', fontWeight: 700 }}>{totalChamados ? Math.round((abertosCh / totalChamados) * 100) : 0}% do total</small></div>
            <div onClick={() => setFiltro(filtro === 'Em Atendimento' ? 'Todos' : 'Em Atendimento')} style={{ background: '#fff', borderRadius: 16, padding: 16, textAlign: 'center', cursor: 'pointer', borderTop: '4px solid #f59e0b', boxShadow: filtro === 'Em Atendimento' ? '0 0 0 2px #f59e0b' : '0 4px 14px rgba(0,0,0,.05)' }}><div style={{ fontSize: 22 }}>🟡</div><small style={{ color: '#64748b' }}>Em Atendimento</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>{emAtendCh}</div><small style={{ color: '#d97706', fontWeight: 700 }}>Em andamento</small></div>
            <div onClick={() => setFiltro(filtro === 'Fechado' ? 'Todos' : 'Fechado')} style={{ background: '#fff', borderRadius: 16, padding: 16, textAlign: 'center', cursor: 'pointer', borderTop: '4px solid #22c55e', boxShadow: filtro === 'Fechado' ? '0 0 0 2px #22c55e' : '0 4px 14px rgba(0,0,0,.05)' }}><div style={{ fontSize: 22 }}>✅</div><small style={{ color: '#64748b' }}>Fechados</small><div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1 }}>{fechadosCh}</div><small style={{ color: '#16a34a', fontWeight: 700 }}>{taxaCh}% resolvidos</small></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 4px 14px rgba(0,0,0,.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={{ margin: 0 }}>Chamados por Status</h3><span style={{ fontSize: 12, background: '#f1f5f9', padding: '4px 10px', borderRadius: 99, fontWeight: 700 }}>{taxaCh}% resolvidos</span></div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 14 }}>
                {(() => { const itens = [{ label: 'Aberto', val: abertosCh, cor: '#ef4444' }, { label: 'Em Atendimento', val: emAtendCh, cor: '#f59e0b' }, { label: 'Fechado', val: fechadosCh, cor: '#22c55e' }]; let acc = 0; const tot = totalChamados || 1; const parts = itens.map(x => { const pct = (x.val / tot) * 100; const s = acc; acc += pct; return `${x.cor} ${s}% ${acc}%`; }); return <div style={{ width: 130, height: 130, borderRadius: '50%', background: totalChamados ? `conic-gradient(${parts.join(',')})` : '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 82, height: 82, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 22, lineHeight: 1 }}>{totalChamados}</strong><small style={{ color: '#888' }}>total</small><small style={{ color: '#16a34a', fontWeight: 700, fontSize: 11 }}>{taxaCh}% ok</small></div></div>; })()}
                <div style={{ flex: 1 }}>{[{ label: 'Aberto', val: abertosCh, cor: '#ef4444' }, { label: 'Em Atendimento', val: emAtendCh, cor: '#f59e0b' }, { label: 'Fechado', val: fechadosCh, cor: '#22c55e' }].map(x => <div key={x.label} onClick={() => setFiltro(x.label)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: x.cor, marginRight: 8 }}></span>{x.label} <small style={{ color: '#94a3b8' }}>{totalChamados ? Math.round((x.val / totalChamados) * 100) : 0}%</small></span><strong>{x.val}</strong></div>)}</div>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', margin: '12px 0 0', background: '#f8fafc', padding: 10, borderRadius: 10 }}>💡 {abertosCh + emAtendCh > 0 ? `Você tem ${abertosCh + emAtendCh} em aberto - foque em fechar o de Em Atendimento primeiro.` : 'Tudo zerado! Nenhum chamado pendente. 🎉'}</p>
            </div>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 4px 14px rgba(0,0,0,.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={{ margin: 0 }}>Chamados por Prioridade</h3><span style={{ fontSize: 12, background: '#fef2f2', color: '#dc2626', padding: '4px 10px', borderRadius: 99, fontWeight: 700 }}>Alta: {lista.filter(c => c.prioridade === 'Alta').length}</span></div>
              {[{ label: 'Alta', val: lista.filter(c => c.prioridade === 'Alta').length, cor: '#ef4444', emoji: '🔴' }, { label: 'Media', val: lista.filter(c => c.prioridade === 'Media').length, cor: '#f59e0b', emoji: '🟡' }, { label: 'Baixa', val: lista.filter(c => c.prioridade === 'Baixa').length, cor: '#22c55e', emoji: '🟢' }].map(x => <div key={x.label} style={{ marginTop: 14 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.emoji} {x.label}</span><strong>{x.val} <small style={{ color: '#94a3b8', fontWeight: 400 }}>{totalChamados ? Math.round((x.val / totalChamados) * 100) : 0}%</small></strong></div><div style={{ height: 12, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden', marginTop: 6 }}><div style={{ width: `${totalChamados ? Math.round((x.val / totalChamados) * 100) : 0}%`, height: '100%', background: x.cor, borderRadius: 99, transition: '.3s' }}></div></div></div>)}
              {!totalChamados && <p style={{ fontSize: 12, color: '#888', marginTop: 12 }}>Sem chamados ainda.</p>}
              <p style={{ fontSize: 12, color: '#64748b', margin: '14px 0 0', background: '#fffbeb', padding: 10, borderRadius: 10 }}>⚠ Prioridade Alta sempre no topo - se aparecer Alta, resolve antes da Baixa.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginTop: 12 }}>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 4px 14px rgba(0,0,0,.05)' }}><h3 style={{ margin: '0 0 8px' }}>Chamados por Equipe</h3>{chamadosPorEquipe.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>👥 {x.label}</span><strong>{x.val} <small style={{ color: '#94a3b8' }}>{totalChamados ? Math.round((x.val / totalChamados) * 100) : 0}%</small></strong></div><div style={{ height: 10, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${Math.round((x.val / (totalChamados || 1)) * 100)}%`, height: '100%', background: '#2563eb', borderRadius: 99 }}></div></div></div>)}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>{TEMPLATES.map(t => <button key={t.titulo} onClick={() => usarTemplate(t)} className="modelo-btn" style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '8px 14px', borderRadius: 99, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>{t.titulo}</button>)}</div>

          <form onSubmit={salvar} className="glass" style={{ padding: 20, borderRadius: 16, marginTop: 12, background: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div><h3 style={{ margin: 0, fontSize: 18 }}>{editingId ? '✏ Editando chamado' : '➕ Novo chamado'}</h3><small style={{ color: '#888' }}>{editingId ? 'Altere só o que precisar e salve' : 'Preencha e crie em segundos'}</small></div>
              {editingId && <button type="button" onClick={() => { setEditingId(null); setForm({ titulo: '', descricao: '', cliente: '', telefone: '', ativoId: '', ativoNome: '', prioridade: 'Media', status: 'Aberto', atribuidoPara: '' }); }} style={{ background: '#f1f5f9', border: 0, padding: '6px 12px', borderRadius: 99, cursor: 'pointer' }}>✕ Cancelar edição</button>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>TÍTULO DO PROBLEMA *</label><input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} placeholder="Ex: Impressora parou urgente" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>DESCRIÇÃO</label><textarea value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} placeholder="O que está acontecendo? Ex: Não liga, faz barulho, pisca luz vermelha..." rows={2} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box', resize: 'vertical' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>CLIENTE</label><input value={form.cliente} onChange={e => setForm({ ...form, cliente: e.target.value })} placeholder="Ex: Dona Maria" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>TELEFONE / WHATSAPP</label><input value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} placeholder="(91) 99999-0000" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>ATIVO / MÁQUINA</label><select value={form.ativoId} onChange={e => setForm({ ...form, ativoId: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}><option value="">Qual máquina? (opcional)</option>{ativos.map(a => <option key={a.id} value={a.id}>{a.nome} ({a.codigo})</option>)}</select></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>ATRIBUIR PARA</label><input value={form.atribuidoPara} onChange={e => setForm({ ...form, atribuidoPara: e.target.value })} placeholder="Ex: Helton" list="tecnicos" style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', marginTop: 4, boxSizing: 'border-box' }} /><datalist id="tecnicos"><option value="Helton" /><option value="Geral" /><option value="Suporte" /><option value="Manutencao" /><option value="TI" /></datalist></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>PRIORIDADE</label><select value={form.prioridade} onChange={e => setForm({ ...form, prioridade: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: form.prioridade === 'Alta' ? '#fef2f2' : form.prioridade === 'Media' ? '#fffbeb' : '#f0fdf4', marginTop: 4, boxSizing: 'border-box', fontWeight: 700 }}><option>Baixa</option><option>Media</option><option>Alta</option></select></div>
              <div><label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>STATUS</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}><option>Aberto</option><option>Em Atendimento</option><option>Fechado</option></select></div>
            </div>
            <button type="submit" style={{ width: '100%', marginTop: 16, padding: 14, border: 0, borderRadius: 12, background: editingId ? '#22c55e' : 'linear-gradient(90deg, #2563eb, #3b82f6)', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>{editingId ? '💾 Salvar edição' : '➕ Criar chamado completo'}</button>
          </form>

          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="🔍 Buscar por título, cliente ou ativo..." style={{ flex: 1, minWidth: 220, padding: 10, borderRadius: 10, border: '1px solid #e2e8f0' }} />
            <select value={filtro} onChange={e => setFiltro(e.target.value)} style={{ padding: 10, borderRadius: 10, border: '1px solid #e2e8f0' }}><option>Todos</option><option>Aberto</option><option>Em Atendimento</option><option>Fechado</option></select>
            <button onClick={() => setView(view === 'kanban' ? 'lista' : 'kanban')} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontWeight: 700 }}>{view === 'kanban' ? '📋 Ver como Lista' : '📊 Ver como Kanban'}</button>
          </div>

          {filtro !== 'Todos' && (
            <div style={{ marginTop: 12, background: '#fef3c7', border: '1px solid #f59e0b', padding: '10px 14px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>🔍 <strong>Filtro ativo: {filtro}</strong> — por isso o Kanban só mostra essa coluna.</span>
              <button onClick={() => setFiltro('Todos')} style={{ background: '#f59e0b', color: '#fff', border: 0, padding: '6px 14px', borderRadius: 99, fontWeight: 700, cursor: 'pointer' }}>✕ Limpar filtro</button>
            </div>
          )}
          {busca && (
            <div style={{ marginTop: 8, background: '#eff6ff', border: '1px solid #3b82f6', padding: '10px 14px', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>🔍 Buscando por: <strong>{busca}</strong></span>
              <button onClick={() => setBusca('')} style={{ background: '#2563eb', color: '#fff', border: 0, padding: '6px 14px', borderRadius: 99, fontWeight: 700, cursor: 'pointer' }}>✕ Limpar busca</button>
            </div>
          )}

          {fechando && (<div style={{ background: '#fff', border: '2px solid #22c55e', padding: 16, borderRadius: 10, marginBottom: 12, marginTop: 12 }}><h3 style={{ marginTop: 0 }}>Fechar chamado - Qual foi a solucao?</h3><input value={solucao} onChange={e => setSolucao(e.target.value)} placeholder="Solucao - ex: Trocou toner, testou e funcionou" style={{ width: '100%', padding: 10, marginBottom: 8, boxSizing: 'border-box' }} /><input value={valor} onChange={e => setValor(e.target.value)} placeholder="Valor R$ - ex: 120,00" style={{ width: '100%', padding: 10, marginBottom: 8, boxSizing: 'border-box' }} /><div style={{ display: 'flex', gap: 8 }}><button onClick={confirmarFechamento} style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Confirmar e Fechar</button><button onClick={() => setFechando(null)} className="btn-cancel">Cancelar</button></div></div>)}

          {view === 'kanban' ? (
            <div className="kanban">{colunasVisiveis.map(col => (
              <div key={col} className="kanban-col"><h4>{col} ({filtrados.filter(c => c.status === col).length})</h4>
                {filtrados.filter(c => c.status === col).map(c => (
                  <div key={c.id} className="kanban-card"><strong>{c.titulo}</strong><p style={{ fontSize: 13, color: '#555', margin: '6px 0' }}>{c.descricao || 'Sem descricao'}</p><div style={{ fontSize: 12 }}><strong>Cliente:</strong> {c.cliente || 'Sem cliente'} {c.telefone && `(${c.telefone})`}<br /><strong>Ativo:</strong> {c.ativoNome || 'Não informado'}<br /><strong>Equipe:</strong> {c.equipe}</div><div style={{ marginTop: 6 }}><span className={`badge ${badgeP(c.prioridade)}`}>{c.prioridade}</span> <span className="chip">{sla(c)}</span></div>{c.solucao && <div style={{ fontSize: 12, background: '#e8f5e9', padding: 6, borderRadius: 6, marginTop: 6 }}><strong>Solucao:</strong> {c.solucao} - R$ {parseValor(c.valor).toFixed(2)}</div>}
                    <div style={{ fontSize: 12, marginTop: 4 }}>👤 Atribuido: <strong>{c.atribuidoPara || 'Sem responsavel'}</strong> <select value={c.atribuidoPara || ''} onChange={e => atribuir(c.id, e.target.value)} style={{ marginLeft: 4, fontSize: 12, padding: '2px 4px', borderRadius: 6 }}><option value="">Atribuir...</option><option>Helton</option><option>Geral</option><option>Suporte</option><option>Manutencao</option><option>TI</option></select></div>
                    <button onClick={() => setDetalheId(detalheId === c.id ? null : c.id)} className="btn-cancel" style={{ marginTop: 8, width: '100%' }}>{detalheId === c.id ? 'Fechar historico' : `Ver historico (${(c.historico || []).length})`}</button>
                    {detalheId === c.id && (<div style={{ fontSize: 12, background: '#f8f9fa', padding: 8, borderRadius: 6, marginTop: 6 }}>{(c.historico || []).map((h, i) => <div key={i}>- {h}</div>)}<div style={{ display: 'flex', gap: 6, marginTop: 8 }}><input value={comentario} onChange={e => setComentario(e.target.value)} placeholder="Add comentario..." style={{ flex: 1, padding: 6 }} /><button onClick={() => addComentario(c.id)} className="btn-cancel">+</button></div></div>)}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>{col !== 'Aberto' && <button className="btn-cancel" onClick={() => mover(c.id, col === 'Fechado' ? 'Em Atendimento' : 'Aberto')}>Voltar</button>}{col !== 'Fechado' && <button className="btn-edit" onClick={() => mover(c.id, col === 'Aberto' ? 'Em Atendimento' : 'Fechado')}>Avancar</button>}<button className="btn-cancel" onClick={() => startEdit(c)}>Editar</button><button className="btn-cancel" onClick={() => imprimirOS(c)}>Imprimir OS</button><button className="btn-delete" onClick={() => excluir(c.id)}>Excluir</button></div></div>
                ))}
              </div>
            ))}</div>
          ) : (
            <ul className="products-list">{filtrados.map(c => (
              <li key={c.id} className="product-item"><span><strong>{c.titulo}</strong> - {c.descricao}<br /><small>Cliente: {c.cliente || 'Sem cliente'} | Ativo: {c.ativoNome || 'Não informado'} | {c.equipe} - {sla(c)} {c.solucao && `| Solucao: ${c.solucao} R$ ${parseValor(c.valor).toFixed(2)}`}</small></span><div className="product-actions"><button onClick={() => imprimirOS(c)} className="btn-cancel">OS</button><button onClick={() => startEdit(c)} className="btn-edit">Editar</button><button onClick={() => excluir(c.id)} className="btn-delete">Excluir</button></div></li>
            ))}</ul>
          )}
          {filtrados.length === 0 && <div className="empty-state">Nenhum chamado. Crie o primeiro acima com cliente + ativo.</div>}
        </div></div>
      </div>
    </div>
  );
}

