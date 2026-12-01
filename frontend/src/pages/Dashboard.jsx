// ============================================================
// DASHBOARD - CORRIGIDO: TUDO DA API, SEM localStorage
// ============================================================
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [chamados, setChamados] = useState([]);
  const [ativos, setAtivos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('accessToken');
    navigate('/login', { replace: true });
  };

  // CORRIGIDO: Carrega tudo da API em paralelo, sem localStorage
  useEffect(() => {
    const carregar = async () => {
      try {
        const [prodRes, tickRes, ativoRes] = await Promise.allSettled([
          api.get('/products'),
          api.get('/tickets'),
          api.get('/assets'),
        ]);

        // Produtos
        if (prodRes.status === 'fulfilled') {
          const d = prodRes.value.data;
          setProducts(Array.isArray(d) ? d : (d?.data || []));
        }

        // Chamados - tenta /tickets, se falhar tenta /chamados
        let tickets = [];
        if (tickRes.status === 'fulfilled') {
          const d = tickRes.value.data;
          tickets = Array.isArray(d) ? d : (d?.data || []);
        } else {
          try {
            const r2 = await api.get('/chamados');
            const d2 = r2.data;
            tickets = Array.isArray(d2) ? d2 : (d2?.data || []);
          } catch {}
        }
        // Normaliza campos: title/titulo, priority/prioridade, status
        setChamados(tickets.map(c => {
          let st = c.status || 'Aberto';
          if (st === 'Em Atendimento') st = 'Em Andamento';
          return {
            id: c.id,
            titulo: c.title || c.titulo || 'Sem título',
            descricao: c.description || c.descricao || '',
            prioridade: c.priority || c.prioridade || 'Média',
            status: st,
            equipe: c.team || c.equipe || '',
          };
        }));

        // Ativos - CORRIGIDO: antes vinha só do localStorage, sempre 0
        if (ativoRes.status === 'fulfilled') {
          const d = ativoRes.value.data;
          const arr = Array.isArray(d) ? d : (d?.data || []);
          setAtivos(arr.map(a => ({
            id: a.id,
            nome: a.name || a.nome || '',
            status: a.status || a.tipo || 'Ativo',
            tipo: a.type || a.tipo || '',
          })));
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    carregar();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const total = useMemo(() => products.reduce((a, p) => a + Number(p.price || 0), 0), [products]);
  const media = products.length ? total / products.length : 0;
  const abertos = chamados.filter(c => c.status === 'Aberto').length;
  const fechados = chamados.filter(c => c.status === 'Fechado').length;
  const taxa = chamados.length ? Math.round((fechados / chamados.length) * 100) : 0;
  const baixoEstoque = products.filter(p => p.stock !== undefined && Number(p.stock) < 5).length;
  const altaAberta = chamados.filter(c => c.status !== 'Fechado' && c.prioridade === 'Alta').length;
  const previsao = total * 1.12;

  const insights = useMemo(() => {
    const arr = [];
    if (products.length) arr.push({ texto: `Voce tem ${products.length} produtos com ticket medio de R$ ${media.toFixed(2)}. Previsao para proximo mes: R$ ${previsao.toFixed(2)} (+12%).`, cor: '' });
    if (baixoEstoque) arr.push({ texto: `Estoque critico: ${baixoEstoque} produto(s) abaixo de 5. Repor hoje para nao perder venda.`, cor: 'insight-red' });
    if (altaAberta) arr.push({ texto: `${altaAberta} chamado(s) de alta prioridade em aberto. Resolva primeiro para subir sua taxa de ${taxa}%.`, cor: 'insight-red' });
    if (chamados.length && taxa >= 70) arr.push({ texto: `Excelente! Taxa de resolucao de ${taxa}% - acima da media. Continue assim.`, cor: 'insight-green' });
    if (!chamados.length) arr.push({ texto: 'Sem chamados ainda. Crie um chamado teste para ver o kanban funcionando.', cor: '' });
    return arr;
  }, [products.length, media, previsao, baixoEstoque, altaAberta, chamados.length, taxa]);

  const faixas = useMemo(() => {
    const f = [
      { label: 'Ate R$ 100', val: products.filter(p => Number(p.price || 0) <= 100).length },
      { label: 'R$ 100 a 500', val: products.filter(p => Number(p.price || 0) > 100 && Number(p.price || 0) <= 500).length },
      { label: 'Acima R$ 500', val: products.filter(p => Number(p.price || 0) > 500).length },
    ];
    const max = Math.max(1, ...f.map(x => x.val));
    return f.map(x => ({ ...x, pct: Math.round((x.val / max) * 100) }));
  }, [products]);

  const chamadosPorStatus = useMemo(() => {
    const m = {};
    chamados.forEach(c => { const s = c.status || 'Sem status'; m[s] = (m[s] || 0) + 1; });
    return Object.entries(m).map(([label, val]) => ({ label, val }));
  }, [chamados]);

  const chamadosPorPrioridade = useMemo(() => {
    const m = {};
    chamados.forEach(c => { const s = c.prioridade || 'Sem prioridade'; m[s] = (m[s] || 0) + 1; });
    return Object.entries(m).map(([label, val]) => ({ label, val }));
  }, [chamados]);

  const ativosPorStatus = useMemo(() => {
    const m = {};
    ativos.forEach(a => { const s = a.status || 'Ativo'; m[s] = (m[s] || 0) + 1; });
    return Object.entries(m).map(([label, val]) => ({ label, val }));
  }, [ativos]);

  const maxStatus = Math.max(1, ...chamadosPorStatus.map(x => x.val));
  const maxPrior = Math.max(1, ...chamadosPorPrioridade.map(x => x.val));
  const maxAtivos = Math.max(1, ...ativosPorStatus.map(x => x.val));
  const circ = 2 * Math.PI * 38;

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="app-logo">GPH<span>Gestão Produto</span></div>
        <button className="app-menu active"><span>Dashboard</span></button>
        <button className="app-menu" onClick={() => navigate('/products')}><span>Produtos</span></button>
        <button className="app-menu" onClick={() => navigate('/chamados')}><span>Chamados</span></button>
        <button className="app-menu" onClick={() => navigate('/ativos')}><span>Ativos</span></button>
        <button className="app-menu-logout" onClick={handleLogout}>Sair</button>
      </aside>

      <div className="app-main">
        <div className="app-topbar"><span className="chip pulse">AO VIVO - {now.toLocaleTimeString('pt-BR')}</span></div>
        <div className="app-content"><div className="products-page">

          <style>{`
            .gph-card { background: #fff; border-radius: 16px; padding: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.05); border: 1px solid #f1f5f9; }
            .gph-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.08); }
            .gph-btn-cancel { background: #fff !important; color: #111 !important; border: 1px solid #e2e8f0 !important; padding: 10px 16px; border-radius: 10px; font-weight: 700; cursor: pointer; }
            .gph-empty { text-align: center; padding: 32px; color: #94a3b8; background: #f8fafc; border-radius: 16px; border: 1px dashed #e2e8f0; }
          `}</style>

          <div className="supremo-hero">
            <div><h2>Comando Central Inteligente</h2><small>{now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} - Tudo em tempo real</small></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => navigate('/products')} style={{ background: '#fff', color: '#1e2a4a' }}>Novo Produto</button>
              <button onClick={() => navigate('/chamados')} style={{ background: 'transparent', color: '#fff', border: '1px solid #fff' }}>Novo Chamado</button>
            </div>
          </div>

          {/* Cards topo */}
          <div className="glpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ borderTop: '4px solid #3b82f6', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Produtos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{products.length}</div><small style={{ color: '#3b82f6' }}>R$ {total.toFixed(2)} total</small></div>
            <div className="glass" style={{ borderTop: '4px solid #f59e0b', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Chamados</small><div style={{ fontSize: 32, fontWeight: 800 }}>{chamados.length}</div><small style={{ color: '#f59e0b' }}>{abertos} abertos</small></div>
            <div className="glass" style={{ borderTop: '4px solid #22c55e', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Ativos</small><div style={{ fontSize: 32, fontWeight: 800 }}>{ativos.length}</div><small style={{ color: '#22c55e' }}>Cadastrados</small></div>
            <div className="glass" style={{ borderTop: '4px solid #ef4444', textAlign: 'center', padding: 16 }}><small style={{ color: '#666' }}>Baixo Estoque</small><div style={{ fontSize: 32, fontWeight: 800 }}>{baixoEstoque}</div><small style={{ color: '#ef4444' }}>Abaixo de 5</small></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Chamados por Status</h3>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 12 }}>
                {(() => {
                  let acc = 0; const tot = chamados.length || 1; const cores = ['#22c55e', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6'];
                  const parts = chamadosPorStatus.map((x, i) => { const pct = (x.val / tot) * 100; const s = acc; acc += pct; return `${cores[i % 5]} ${s}% ${acc}%`; });
                  return <div style={{ width: 140, height: 140, borderRadius: '50%', background: chamados.length ? `conic-gradient(${parts.join(',')})` : '#eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: 84, height: 84, background: '#fff', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><strong style={{ fontSize: 22 }}>{chamados.length}</strong><small>total</small></div></div>;
                })()}
                <div style={{ flex: 1 }}>{chamadosPorStatus.map((x, i) => { const cores = ['#22c55e', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6']; return <div key={x.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #eef1f5' }}><span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: cores[i % 5], marginRight: 6 }}></span>{x.label}</span><strong>{x.val}</strong></div>; })}{!chamados.length && <p style={{ fontSize: 12, color: '#888' }}>Sem chamados ainda.</p>}</div>
              </div>
            </div>
            <div className="glass" style={{ padding: 16 }}><h3>Ativos por Status</h3>
              {ativosPorStatus.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${Math.round((x.val / maxAtivos) * 100)}%`, height: '100%', background: '#22c55e', borderRadius: 99 }}></div></div></div>)}
              {!ativos.length && <p style={{ fontSize: 12, color: '#888', marginTop: 10 }}>Não informados ainda.</p>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div className="glass" style={{ padding: 16 }}><h3>Produtos por Faixa de Preco</h3>{faixas.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${x.pct}%`, height: '100%', background: '#3b82f6', borderRadius: 99 }}></div></div></div>)}</div>
            <div className="glass" style={{ padding: 16 }}><h3>Chamados por Prioridade</h3>{chamadosPorPrioridade.map(x => <div key={x.label} style={{ marginTop: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{x.label}</span><strong>{x.val}</strong></div><div style={{ height: 10, background: '#eef1f5', borderRadius: 99, overflow: 'hidden', marginTop: 4 }}><div style={{ width: `${Math.round((x.val / maxPrior) * 100)}%`, height: '100%', background: x.label === 'Alta' ? '#ef4444' : x.label === 'Media' ? '#f59e0b' : '#22c55e', borderRadius: 99 }}></div></div></div>)}{!chamados.length && <p style={{ fontSize: 12, color: '#888', marginTop: 10 }}>Sem chamados ainda.</p>}</div>
          </div>

          {loading ? <p>Carregando...</p> : (<>
            <div className="stat-grid">
              <div className="stat-card"><small>Produtos</small><strong>{products.length}</strong><div><span className="badge badge-blue">R$ {total.toFixed(2)}</span></div></div>
              <div className="stat-card"><small>Previsao proximo mes</small><strong>R$ {previsao.toFixed(2)}</strong><div><span className="badge badge-green">+12% projetado</span></div></div>
              <div className="stat-card"><small>Chamados abertos</small><strong>{abertos}</strong><div><span className="badge badge-yellow">{chamados.length} total</span></div></div>
              <div className="stat-card"><small>Taxa de resolucao</small><strong>{taxa}%</strong></div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
              <div className="glass" style={{ flex: 1, minWidth: 260 }}><h3>Insights automaticos</h3>{insights.map((ins, i) => <div key={i} className={`insight ${ins.cor}`}>{ins.texto}</div>)}</div>
              <div className="glass" style={{ width: 220, textAlign: 'center' }}><h3>Resolucao</h3><svg className="ring" viewBox="0 0 90 90"><circle cx="45" cy="45" r="38" fill="none" stroke="#eef1f5" strokeWidth="10" /><circle cx="45" cy="45" r="38" fill="none" stroke="#22c55e" strokeWidth="10" strokeDasharray={`${(taxa / 100) * circ} ${circ}`} strokeLinecap="round" transform="rotate(-90 45 45)" /><text x="45" y="50" textAnchor="middle" fontSize="18" fontWeight="800">{taxa}%</text></svg><p style={{ fontSize: 12, color: '#666' }}>{fechados} de {chamados.length} fechados</p></div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div className="glass" style={{ flex: 1, minWidth: 260 }}><h3>Acoes rapidas</h3><div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}><button onClick={() => navigate('/products')}>Cadastrar produto</button><button onClick={() => navigate('/chamados')} className="btn-cancel">Abrir chamado urgente</button><button onClick={() => navigate('/ativos')} className="btn-cancel">Cadastrar ativo com QR</button></div></div>
            </div>
          </>)}
        </div></div>
      </div>
    </div>
  );
}

