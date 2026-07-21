import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Wallet, CheckCircle, AlertCircle } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function RegisterSession() {
  const { t } = useTranslation();
  const [activeSession, setActiveSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [cashAmount, setCashAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSession = async () => {
    try {
      const { data } = await api.get('/finance/register/active');
      setActiveSession(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const handleOpenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashAmount || isNaN(Number(cashAmount))) return;
    
    setActionLoading(true);
    setError('');
    try {
      await api.post('/finance/register/open', { opening_cash: Number(cashAmount) });
      setSuccess('Register opened successfully.');
      setCashAmount('');
      await fetchSession();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to open register.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleCloseRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashAmount || isNaN(Number(cashAmount))) return;

    setActionLoading(true);
    setError('');
    try {
      const { data } = await api.post('/finance/register/close', { 
        actual_closing_cash: Number(cashAmount),
        notes
      });
      setSuccess(`Register closed. Discrepancy: ${data.discrepancy} DA`);
      setCashAmount('');
      setNotes('');
      await fetchSession();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to close register.');
    } finally {
      setActionLoading(false);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading register status...</div>;

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className={clsx("p-6 text-white flex items-center justify-between", activeSession ? "bg-emerald-600" : "bg-slate-700")}>
          <div className="flex items-center space-x-4">
            <Wallet className="w-8 h-8" />
            <div>
              <h2 className="text-xl font-bold">{t('register.title')}</h2>
              <p className="text-emerald-100">{activeSession ? t('register.session_open') : t('register.session_closed')}</p>
            </div>
          </div>
          {activeSession && (
            <div className="text-right">
              <p className="text-sm text-emerald-100">{t('register.opened_at')}</p>
              <p className="font-medium">{new Date(activeSession.opening_time).toLocaleTimeString()}</p>
            </div>
          )}
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl flex items-center">
              <AlertCircle className="w-5 h-5 mr-2" />
              {error}
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl flex items-center">
              <CheckCircle className="w-5 h-5 mr-2" />
              {success}
            </div>
          )}

          {!activeSession ? (
            <form onSubmit={handleOpenRegister} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t('register.opening_cash')}</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={cashAmount}
                  onChange={e => setCashAmount(e.target.value)}
                  className="w-full text-2xl py-3 px-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
                  placeholder="0"
                />
                <p className="mt-2 text-sm text-slate-500">{t('register.count_drawer')}</p>
              </div>
              <button
                type="submit"
                disabled={actionLoading}
                className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
              >
                {actionLoading ? t('register.opening') : t('register.open_register')}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCloseRegister} className="space-y-6">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-6">
                <p className="text-sm text-slate-500">Opening Cash: <span className="font-bold text-slate-900">{activeSession.opening_cash} DA</span></p>
                <p className="text-sm text-slate-500 mt-1">{t('register.cashier')} <span className="font-bold text-slate-900">{activeSession.user_name}</span></p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t('register.actual_closing')}</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  required
                  value={cashAmount}
                  onChange={e => setCashAmount(e.target.value)}
                  className="w-full text-2xl py-3 px-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
                  placeholder="0"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{t('register.closing_notes')}</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full py-3 px-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
                  placeholder={t('register.discrepancies')}
                  rows={2}
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
              >
                {actionLoading ? t('register.closing') : t('register.close_register')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
