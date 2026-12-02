// GPI - Utils comercial
export const fmtMoeda = (v) => {
  const n = Number(v) || 0;
  if (n === 0) return 'A definir';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};
export const fmtData = (d) => {
  if (!d) return 'Não informado';
  try { return new Date(d).toLocaleDateString('pt-BR'); } catch { return String(d); }
};
export const corStatus = (s) => {
  if (s === 'Aberto') return { bg: '#fee2e2', cor: '#991b1b', txt: '🔴 Aberto' };
  if (s === 'Em Atendimento') return { bg: '#fef9c3', cor: '#854d0e', txt: '🟡 Em Atendimento' };
  if (s === 'Fechado') return { bg: '#dcfce7', cor: '#166534', txt: '✅ Fechado' };
  return { bg: '#f1f5f9', cor: '#334155', txt: s || 'Não informado' };
};
export const corPrioridade = (p) => {
  if (p === 'Alta') return { bg: '#fee2e2', cor: '#991b1b', txt: '🔴 Alta' };
  if (p === 'Media') return { bg: '#fef9c3', cor: '#854d0e', txt: '🟡 Média' };
  return { bg: '#dcfce7', cor: '#166534', txt: '🟢 Baixa' };
};
export const exportCSV = (nome, linhas, colunas) => {
  const head = colunas.join(';');
  const body = linhas.map(l => colunas.map(c => `"${String(l[c] ?? '').replace(/"/g, '')}"`).join(';')).join('\n');
  const blob = new Blob(['\ufeff' + head + '\n' + body], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome + '.csv';
  a.click();
};
