// CHAMADOS - COMPLETO COM IMPRIMIR OS / FECHAR OS
// GPH Gestão Produto - Chamados / OS
// Botões sempre visíveis no detalhe do chamado

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

export default function Chamados() {
  const navigate = useNavigate();

  const [lista, setLista] = useState([]);
  const [ativos, setAtivos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [selecionado, setSelecionado] = useState(null);

  const [form, setForm] = useState({
    ativoId: '',
    titulo: '',
    descricao: '',
    status: 'Aberto',
    prioridade: 'Média',
  });

  // 1 - CARREGAR CHAMADOS + ATIVOS
  const carregar = async () => {
    try {
      let dados = [];
      try {
        const res = await api.get('/tickets');
        dados = Array.isArray(res.data) ? res.data : (res.data.data || []);
      } catch {
        const res2 = await api.get('/chamados');
        dados = Array.isArray(res2.data) ? res2.data : (res2.data.data || []);
      }
      setLista(dados.map(c => ({
        id: c.id,
        codigo: c.code || c.codigo || `OS-${String(c.id).slice(-4)}`,
        titulo: c.title || c.titulo || 'Sem título',
        descricao: c.description || c.descricao || '',
        defeito: c.description || c.descricao || '',
        status: c.status || 'Aberto',
        prioridade: c.priority || c.prioridade || 'Média',
        ativoId: c.assetId || c.ativoId || '',
        ativoNome: c.asset?.name || c.ativoNome || c.ativo || '',
        codigoAtivo: c.asset?.code || c.codigoAtivo || '',
        cliente: c.cliente || c.responsible || c.asset?.responsible || '',
        createdAt: c.createdAt || c.created_at,
        raw: c,
      })));
    } catch (e) { console.error(e); }
    finally { setCarregando(false); }
  };

  const carregarAtivos = async () => {
    try {
      const { data } = await api.get('/assets');
      const arr = Array.isArray(data) ? data : (data.data || []);
      setAtivos(arr.map(a => ({
        id: a.id,
        codigo: a.code || 'ATV-0000',
        nome: a.name || 'Sem nome',
        tipo: a.type || '',
      })));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { carregar(); carregarAtivos(); }, []);

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('accessToken');
    navigate('/login', { replace: true });
  };

  // 2 - CRIAR CHAMADO
  const criar = async (e) => {
    e.preventDefault();
    if (!form.ativoId) return alert('Selecione a máquina!');
    if (!form.titulo.trim()) return alert('Digite o título!');
    try {
      const payload = {
        assetId: form.ativoId,
        title: form.titulo.trim(),
        description: form.descricao.trim(),
        status: form.status,
        priority: form.prioridade,
      };
      try { await api.post('/tickets', payload); }
      catch { await api.post('/chamados', payload); }
      setForm({ ativoId: '', titulo: '', descricao: '', status: 'Aberto', prioridade: 'Média' });
      carregar();
    } catch (err) {
      alert('Erro ao criar: ' + (err.response?.data?.message || err.message));
    }
  };

  // 3 - IMPRIMIR OS
  const imprimirOS = (c) => {
    if (!c) return;
    const win = window.open('', '_blank', 'width=800,height=900');
    win.document.write(`
      <html><head><title>OS ${c.codigo}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 30px; color: #111; }
        h1 { font-size: 22px; margin: 0 0 5px; }
        .topo { border-bottom: 2px solid #111; padding-bottom: 10px; margin-bottom: 16px; }
        .linha { margin: 8px 0; font-size: 15px; }
        .linha b { display: inline-block; width: 160px; }
        .box { border: 1px solid #333; padding: 14px; margin-top: 16px; min-height: 100px; }
        .assinatura { display: flex; justify-content: space-between; margin-top: 60px; }
        .assinatura div { border-top: 1px solid #111; width: 45%; text-align: center; padding-top: 6px; font-size: 13px; }
      </style></head><body>
        <div class="topo"><h1>ORDEM DE SERVIÇO - ${c.codigo}</h1><span>GPH Gestão Produto</span></div>
        <div class="linha"><b>Ativo / Máquina:</b> ${c.ativoNome || ''} ${c.codigoAtivo ? `(${c.codigoAtivo})` : ''}</div>
        <div class="linha"><b>Cliente:</b> ${c.cliente || ''}</div>
        <div class="linha"><b>Título:</b> ${c.titulo || ''}</div>
        <div class="linha"><b>Status:</b> ${c.status || ''}</div>
        <div class="linha"><b>Prioridade:</b> ${c.prioridade || ''}</div>
        <div class="linha"><b>Data:</b> ${c.createdAt ? new Date(c.createdAt).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}</div>
        <div class="box"><b>Descrição / Serviço:</b><br><br>${c.descricao || ''}</div>
        <div class="assinatura"><div>Técnico</div><div>Cliente</div></div>
        <script>window.onload = () => { window.print(); }</script>
      </body></html>
    `);
    win.document.close();
  };

  // 4 - FECHAR OS
  const fecharOS = async (id) => {
    if (!id) return;
    if (!confirm('Fechar esta OS?')) return;
    try {
      try { await api.put(`/tickets/${id}`, { status: 'Fechado' }); }
      catch { await api.put(`/chamados/${id}`, { status: 'Fechado' }); }
      carregar();
      setSelecionado(null);
    } catch (err) {
      alert('Erro ao fechar: ' + (err.response?.data?.message || err.message));
    }
  };

  const excluir = async (id) => {
    if (!confirm('Excluir?')) return;
    try {
      try { await api.delete(`/tickets/${id}`); }
      catch { await api.delete(`/chamados/${id}`); }
      carregar();
    } catch { setLista(prev => prev.filter(x => x.id !== id)); }
  };

  const filtrados = lista.filter(c =>
    c.titulo.toLowerCase().includes(busca.toLowerCase()) ||
    c.codigo.toLowerCase().includes(busca.toLowerCase()) ||
    (c.ativoNome || '').toLowerCase().includes(busca.toLowerCase())
  );

  const corStatus = (s) => {
    if (s === 'Aberto') return { background: '#dbeafe', color: '#1e40af' };
    if (s === 'Em Andamento') return { background: '#fef3c7', color: '#92400e' };
    if (s === 'Fechado') return { background: '#dcfce7', color: '#166534' };
    return { background: '#f1f5f9', color: '#334155' };
  };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto', fontFamily: 'Inter, system-ui, sans-serif', background: '#f8fafc', minHeight: '100vh', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#0f172a' }}>Chamados</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Ordens de Serviço - GPH Gestão Produto</p>
        </div>
        <button onClick={handleLogout} style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontWeight: 700 }}>Sair</button>
      </div>

      {/* FORM NOVO CHAMADO */}
      <form onSubmit={criar} style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 20 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 800 }}>Novo Chamado</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>QUAL MÁQUINA?</label>
            <select value={form.ativoId} onChange={e => setForm({ ...form, ativoId: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}>
              <option value="">Selecione a máquina...</option>
              {ativos.map(a => (<option key={a.id} value={a.id}>{a.nome} ({a.codigo})</option>))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>TÍTULO / DEFEITO</label>
            <input value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} placeholder="Ex: Não liga, tela azul, troca de tela..." style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginTop: 4, boxSizing: 'border-box' }} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, marginTop: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>DESCRIÇÃO</label>
            <input value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} placeholder="Detalhes..." style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginTop: 4, boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>STATUS</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}>
              <option>Aberto</option><option>Em Andamento</option><option>Fechado</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>PRIORIDADE</label>
            <select value={form.prioridade} onChange={e => setForm({ ...form, prioridade: e.target.value })} style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}>
              <option>Baixa</option><option>Média</option><option>Alta</option>
            </select>
          </div>
          <button type="submit" style={{ padding: '12px 22px', borderRadius: 10, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 800, cursor: 'pointer', alignSelf: 'end' }}>+ Abrir Chamado</button>
        </div>
      </form>

      <div style={{ background: '#fff', padding: 14, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por título, código ou máquina..." style={{ flex: 1, padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', boxSizing: 'border-box' }} />
        <span style={{ fontSize: 13, color: '#64748b', fontWeight: 700 }}>{filtrados.length} chamado(s)</span>
      </div>

      {carregando ? (
        <div style={{ background: '#fff', padding: 30, borderRadius: 14, textAlign: 'center', color: '#64748b' }}>Carregando...</div>
      ) : filtrados.length === 0 ? (
        <div style={{ background: '#fff', padding: 30, borderRadius: 14, textAlign: 'center', color: '#64748b' }}>Nenhum chamado. Abra um acima.</div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtrados.map(c => (
            <div key={c.id} style={{ background: '#fff', padding: 16, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 16 }}>{c.titulo}</strong>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 8px', borderRadius: 20 }}>{c.codigo}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 20, ...corStatus(c.status) }}>{c.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>Máquina: {c.ativoNome} {c.codigoAtivo ? `(${c.codigoAtivo})` : ''} • Prioridade: {c.prioridade}</div>
                  {c.descricao && <div style={{ fontSize: 13, color: '#334155', marginTop: 4 }}>{c.descricao}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button onClick={() => setSelecionado(c)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>Ver</button>
                  <button onClick={() => imprimirOS(c)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>🖨 Imprimir OS</button>
                  {c.status !== 'Fechado' && <button onClick={() => fecharOS(c.id)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #fee2e2', background: '#fff', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>Fechar OS</button>}
                  <button onClick={() => excluir(c.id)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontWeight: 700, cursor: 'pointer' }}>Excluir</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL DETALHE - BOTÕES SEMPRE VISÍVEIS AQUI TAMBÉM */}
      {selecionado && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}>
          <div style={{ background: '#fff', width: '100%', maxWidth: 560, borderRadius: 14, padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>OS {selecionado.codigo}</h2>
              <button onClick={() => setSelecionado(null)} style={{ border: 'none', background: '#f1f5f9', padding: '6px 10px', borderRadius: 8, cursor: 'pointer', fontWeight: 700 }}>X</button>
            </div>
            <p style={{ color: '#64748b', fontSize: 14, margin: '8px 0 0' }}>{selecionado.titulo}</p>
            <div style={{ fontSize: 14, color: '#334155', marginTop: 14, lineHeight: 1.6 }}>
              <div><b>Máquina:</b> {selecionado.ativoNome} {selecionado.codigoAtivo ? `(${selecionado.codigoAtivo})` : ''}</div>
              <div><b>Status:</b> {selecionado.status}</div>
              <div><b>Prioridade:</b> {selecionado.prioridade}</div>
              <div><b>Descrição:</b> {selecionado.descricao || '-'}</div>
            </div>

            {/* SEU BLOCO - AGORA DENTRO DO MODAL */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
              <button
                onClick={() => imprimirOS(selecionado)}
                style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                🖨 Imprimir OS
              </button>

              <button
                onClick={() => fecharOS(selecionado?.id)}
                style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid #fee2e2', background: '#fff', color: '#dc2626', fontWeight: 800, cursor: 'pointer' }}
              >
                Fechar OS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
