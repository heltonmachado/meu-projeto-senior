// ATIVOS - FINAL CORRIGIDO: SALVA NO BACKEND /assets + COMENTADO
// GPH Gestão Produto - Ativos / Máquinas
// Lógica preservada: carregar / criar / excluir / mudarStatus
// Tipos GPH: Computador, Monitor, Impressora, Micro-ondas, Televisão, Pack de Baterias, BMS, Outros

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api.js';

export default function Ativos() {
  const navigate = useNavigate();

  // Lista de ativos vindos do backend
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);

  // Formulário de novo ativo - mesmos campos que o backend espera
  const [form, setForm] = useState({
    nome: '',
    tipo: 'Computador',
    status: 'Ativo',
    responsavel: '',
    garantia: '',
  });

  // Busca / filtro simples
  const [busca, setBusca] = useState('');

  // 1 - CARREGAR: busca todos os ativos do backend
  const carregar = async () => {
    try {
      const { data } = await api.get('/assets');
      const arr = Array.isArray(data) ? data : (data.data || []);
      setLista(arr.map(a => ({
        id: a.id,
        codigo: a.code || 'ATV-0000',
        nome: a.name || 'Sem nome',
        tipo: a.type || 'Computador',
        status: a.status || 'Ativo',
        responsavel: a.responsible || '',
        garantia: a.warranty ? String(a.warranty).slice(0, 10) : '',
        historico: [],
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => { carregar(); }, []);

  // 2 - LOGOUT: limpa token e volta pro login
  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('accessToken');
    navigate('/login', { replace: true });
  };

  // 3 - CRIAR: salva novo ativo no backend /assets
  // Backend gera o código sozinho (ATV-XXXX) - frontend não envia code
  const criar = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return alert('Digite o nome!');
    try {
      await api.post('/assets', {
        name: form.nome.trim(),
        type: form.tipo,
        status: form.status,
        responsible: form.responsavel,
        warranty: form.garantia || null,
      });
      setForm({ nome: '', tipo: 'Computador', status: 'Ativo', responsavel: '', garantia: '' });
      carregar();
    } catch (err) {
      alert('Erro ao criar: ' + (err.response?.data?.message || err.message));
    }
  };

  // 4 - EXCLUIR: deleta no backend e recarrega
  const excluir = async (id) => {
    if (!confirm('Excluir?')) return;
    try {
      await api.delete(`/assets/${id}`);
      carregar();
    } catch {
      setLista(prev => prev.filter(a => a.id !== id));
    }
  };

  // 5 - MUDAR STATUS: Ativo / Inativo / Manutenção
  const mudarStatus = async (id, status) => {
    try {
      await api.put(`/assets/${id}`, { status });
      carregar();
    } catch {
      setLista(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    }
  };

  // Filtro por busca - nome, código ou tipo
  const filtrados = lista.filter(a =>
    a.nome.toLowerCase().includes(busca.toLowerCase()) ||
    a.codigo.toLowerCase().includes(busca.toLowerCase()) ||
    a.tipo.toLowerCase().includes(busca.toLowerCase())
  );

  // Cor do badge por status
  const corStatus = (s) => {
    if (s === 'Ativo') return { background: '#dcfce7', color: '#166534' };
    if (s === 'Manutenção') return { background: '#fef3c7', color: '#92400e' };
    return { background: '#fee2e2', color: '#991b1b' };
  };

  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto', fontFamily: 'Inter, system-ui, sans-serif', background: '#f8fafc', minHeight: '100vh', boxSizing: 'border-box' }}>
      {/* CABEÇALHO */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#0f172a' }}>Ativos</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>Cadastro de máquinas e equipamentos - GPH Gestão Produto</p>
        </div>
        <button onClick={handleLogout} style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontWeight: 700 }}>Sair</button>
      </div>

      {/* FORM NOVO ATIVO */}
      <form onSubmit={criar} style={{ background: '#fff', padding: 20, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 20 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 800 }}>Novo Ativo</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>NOME DO ATIVO</label>
            <input
              value={form.nome}
              onChange={e => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Micro-ondas, Televisão, Pack de Baterias, BMS..."
              style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginTop: 4, boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>TIPO</label>
            <select
              value={form.tipo}
              onChange={e => setForm({ ...form, tipo: e.target.value })}
              style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}
            >
              <option>Computador</option>
              <option>Monitor</option>
              <option>Impressora</option>
              <option>Micro-ondas</option>
              <option>Televisão</option>
              <option>Pack de Baterias</option>
              <option>BMS</option>
              <option>Bateria</option>
              <option>Eletrodoméstico</option>
              <option>Eletrônica</option>
              <option>Outros</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>STATUS</label>
            <select
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
              style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', marginTop: 4, boxSizing: 'border-box' }}
            >
              <option>Ativo</option>
              <option>Manutenção</option>
              <option>Inativo</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, marginTop: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>RESPONSÁVEL (opcional)</label>
            <input
              value={form.responsavel}
              onChange={e => setForm({ ...form, responsavel: e.target.value })}
              placeholder="Ex: Helton"
              style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginTop: 4, boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>GARANTIA (opcional)</label>
            <input
              type="date"
              value={form.garantia}
              onChange={e => setForm({ ...form, garantia: e.target.value })}
              style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginTop: 4, boxSizing: 'border-box' }}
            />
          </div>
          <button type="submit" style={{ padding: '12px 22px', borderRadius: 10, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 800, cursor: 'pointer', alignSelf: 'end' }}>
            + Adicionar Ativo
          </button>
        </div>
      </form>

      {/* BUSCA */}
      <div style={{ background: '#fff', padding: 14, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
        <input
          value={busca}
          onChange={e => setBusca(e.target.value)}
          placeholder="Buscar por nome, código ou tipo... Ex: Micro-ondas"
          style={{ flex: 1, padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', boxSizing: 'border-box' }}
        />
        <span style={{ fontSize: 13, color: '#64748b', fontWeight: 700 }}>{filtrados.length} ativo(s)</span>
      </div>

      {/* LISTA */}
      {carregando ? (
        <div style={{ background: '#fff', padding: 30, borderRadius: 14, textAlign: 'center', color: '#64748b' }}>Carregando ativos...</div>
      ) : filtrados.length === 0 ? (
        <div style={{ background: '#fff', padding: 30, borderRadius: 14, textAlign: 'center', color: '#64748b' }}>
          Nenhum ativo encontrado.<br />
          <span style={{ fontSize: 13 }}>Crie acima: Micro-ondas, Televisão, Pack de Baterias, BMS</span>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtrados.map(a => (
            <div key={a.id} style={{ background: '#fff', padding: 16, borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 16, color: '#0f172a' }}>{a.nome}</strong>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 8px', borderRadius: 20 }}>{a.codigo}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 20, ...corStatus(a.status) }}>{a.status}</span>
                </div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>
                  Tipo: {a.tipo}
                  {a.responsavel ? ` • Responsável: ${a.responsavel}` : ''}
                  {a.garantia ? ` • Garantia até: ${a.garantia}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select
                  value={a.status}
                  onChange={e => mudarStatus(a.id, e.target.value)}
                  style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer' }}
                >
                  <option>Ativo</option>
                  <option>Manutenção</option>
                  <option>Inativo</option>
                </select>
                <button onClick={() => excluir(a.id)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #fee2e2', background: '#fff', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>Excluir</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
