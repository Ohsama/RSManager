import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import { Lock, User as UserIcon } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function Login() {
  const { t } = useTranslation();
  const { login, shopName } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'pin' | 'password'>('pin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'pin') {
        const { data } = await api.post('/auth/pin-login', { username, pin });
        login(data.access_token, data.user);
      } else {
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('password', password);
        const { data } = await api.post('/auth/login', formData, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        login(data.access_token, data.user);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-brand-600 p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-2 truncate" title={shopName}>{shopName}</h1>
          <p className="text-brand-100">{t('auth.welcome')}</p>
        </div>
        
        <div className="p-8">
          <div className="flex rounded-lg bg-slate-100 p-1 mb-8">
            <button
              onClick={() => setMode('pin')}
              className={clsx("flex-1 py-2 text-sm font-medium rounded-md transition-all", mode === 'pin' ? "bg-white shadow text-brand-600" : "text-slate-500 hover:text-slate-700")}
            >
              {t('auth.quick_pin')}
            </button>
            <button
              onClick={() => setMode('password')}
              className={clsx("flex-1 py-2 text-sm font-medium rounded-md transition-all", mode === 'password' ? "bg-white shadow text-brand-600" : "text-slate-500 hover:text-slate-700")}
            >
              {t('auth.password_login')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.username')}</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                  placeholder={t('auth.enter_username')}
                />
              </div>
            </div>

            {mode === 'pin' ? (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.pin_label')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all tracking-widest text-lg font-mono"
                    placeholder="••••"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('auth.password_label')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                    placeholder={t('auth.enter_password')}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 rounded-lg transition-colors shadow-lg shadow-brand-200 disabled:opacity-70 flex justify-center"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                t('auth.sign_in')
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
