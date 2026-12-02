import { useState, useContext, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import api from '../api/api.js';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const isRegister = mode === 'register';

  const criteria = useMemo(() => ({
    length: form.password.length >= 8,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /\d/.test(form.password),
    symbol: /[^A-Za-z0-9\s]/.test(form.password),
    valid: PASSWORD_REGEX.test(form.password),
  }), [form.password]);

  const setField = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    // CORRIGIDO: digitar limpa o erro, não fica travado
    setError('');
  }, []);

  // CORRIGIDO: trocar de modo limpa erro/sucesso e senha, mantém e-mail pra facilitar
  const trocarModo = useCallback(() => {
    setMode(m => (m === 'login' ? 'register' : 'login'));
    setError('');
    setSuccess('');
    setForm(prev => ({ ...prev, password: '' }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const email = form.email.trim().toLowerCase();
    const name = form.name.trim();
    const password = form.password; // senha não faz trim, espaço pode ser parte dela

    // CORRIGIDO: validação antes de chamar API, porque o form tem noValidate
    if (!EMAIL_REGEX.test(email)) return setError('Digite um e-mail válido. Ex: voce@email.com');
    if (!password) return setError('Digite sua senha.');
    if (isRegister) {
      if (name.length < 3) return setError('Nome mínimo 3 caracteres.');
      if (!criteria.valid) return setError('Senha não atende política de segurança: 8+ caracteres, maiúscula, minúscula, número e símbolo.');
    }

    setLoading(true);
    try {
      if (isRegister) {
        // CORRIGIDO: envia só os campos que o backend espera, já com trim
        await api.post('/auth/register', { name, email, password });
        setMode('login');
        setForm(prev => ({ ...prev, email, password: '', name: '' }));
        setSuccess('Conta criada! Agora faça login com seu e-mail e senha.');
      } else {
        await login(email, password);
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      // CORRIGIDO: error como string, não objeto - evita error.message undefined
      const msg = err.response?.data?.message || err.response?.data?.error || err.message || 'Erro inesperado. Tente novamente.';
      // Mensagem amigável pra erro comum
      if (err.response?.status === 409) setError('Este e-mail já tem conta. Clique em "Já tenho conta" e faça login.');
      else if (err.response?.status === 401) setError('E-mail ou senha incorretos.');
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }, [form, isRegister, criteria.valid, login, navigate]);

  return (
    <div className="login-wrapper">
      <form onSubmit={handleSubmit} className="login-card" noValidate>
        <div className="login-brand"><strong>GPI Gestão de Produtos Integrados</strong><span>Gestao de Produtos</span></div>
        <h2>{isRegister ? 'Criar conta' : 'Entrar'}</h2>

        {error && <div className="error-box">{error}</div>}
        {success && <div className="error-box" style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>{success}</div>}

        {isRegister && (
          <input
            value={form.name}
            onChange={e => setField('name', e.target.value)}
            placeholder="Nome completo"
            disabled={loading}
            autoComplete="name"
            maxLength={80}
          />
        )}
        <input
          value={form.email}
          onChange={e => setField('email', e.target.value)}
          placeholder="Email"
          type="email"
          disabled={loading}
          autoComplete="email"
        />

        <div className="password-field">
          <input
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={e => setField('password', e.target.value)}
            placeholder="Senha"
            disabled={loading}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          <button type="button" onClick={() => setShowPassword(v => !v)} className="password-toggle" tabIndex={-1}>
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>

        {isRegister && form.password && (
          <div className="password-criteria">
            <span className={criteria.length ? 'ok' : ''}>8+ chars</span>
            <span className={criteria.upper ? 'ok' : ''}>Maiúscula</span>
            <span className={criteria.lower ? 'ok' : ''}>Minúscula</span>
            <span className={criteria.number ? 'ok' : ''}>Número</span>
            <span className={criteria.symbol ? 'ok' : ''}>Símbolo</span>
          </div>
        )}

        {/* CORRIGIDO: botão sempre clicável pra mostrar o erro, não fica travado sem explicar */}
        <button type="submit" disabled={loading}>
          {loading ? 'Processando...' : (isRegister ? 'Cadastrar' : 'Entrar')}
        </button>
        <button type="button" onClick={trocarModo} disabled={loading} className="secondary">
          {isRegister ? 'Já tenho conta' : 'Criar conta'}
        </button>

        {!isRegister && (
          <Link to="/forgot-password" className="forgot-link">Esqueci minha senha</Link>
        )}
      </form>
    </div>
  );
}
