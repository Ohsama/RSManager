import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Shield, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Settings() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ username: '', full_name: '', email: '', role: 'cashier', password: '', pin: '' });

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', formData);
      setShowModal(false);
      fetchUsers();
      setFormData({ username: '', full_name: '', email: '', role: 'cashier', password: '', pin: '' });
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create user');
    }
  };

  const resetPin = async (userId: number) => {
    const newPin = prompt("Enter new 4-digit PIN for this user:");
    if (!newPin) return;
    if (newPin.length !== 4 || !/^\d+$/.test(newPin)) {
      alert("PIN must be exactly 4 digits!");
      return;
    }
    try {
      await api.put(`/users/${userId}/reset-pin`, { pin: newPin });
      alert('PIN updated!');
    } catch (err) {
      alert('Failed to update PIN');
    }
  };

  const resetPassword = async (userId: number) => {
    const newPass = prompt("Enter new password for this user:");
    if (!newPass) return;
    if (newPass.length < 4) {
      alert("Password must be at least 4 characters!");
      return;
    }
    try {
      await api.put(`/users/${userId}/change-password`, { password: newPass });
      alert('Password updated successfully!');
    } catch (err) {
      alert('Failed to update password');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('settings.title')}</h1>
          <p className="text-slate-500 text-sm">{t('settings.subtitle')}</p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm">
          <Plus className="w-4 h-4 mr-2" /> {t('settings.add_staff')}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center">
          <Shield className="w-5 h-5 mr-2 text-slate-500" />
          <h2 className="font-bold text-slate-700">{t('settings.user_accounts')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-slate-500 text-sm border-b border-slate-200">
                <th className="px-6 py-3 font-medium">{t('settings.name')}</th>
                <th className="px-6 py-3 font-medium">{t('settings.username')}</th>
                <th className="px-6 py-3 font-medium">{t('settings.role')}</th>
                <th className="px-6 py-3 font-medium text-right">{t('settings.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-400">Loading...</td></tr>
              ) : users.map(user => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{user.full_name}</td>
                  <td className="px-6 py-4 text-slate-600">{user.username}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-bold uppercase tracking-wider">
                      {t(`settings.${user.role}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-4">
                    <button onClick={() => resetPassword(user.id)} className="text-sm font-medium text-brand-600 hover:text-brand-800 transition">
                      {t('settings.reset_password')}
                    </button>
                    <button onClick={() => resetPin(user.id)} className="text-sm font-medium text-slate-500 hover:text-slate-700 transition">
                      {t('settings.reset_pin')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">{t('settings.add_staff_modal')}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.full_name')}</label>
                <input required autoFocus value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.username')}</label>
                <input required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.role')}</label>
                <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500">
                  <option value="cashier">{t('settings.cashier')}</option>
                  <option value="technician">{t('settings.technician')}</option>
                  <option value="manager">{t('settings.manager')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.password')}</label>
                  <input type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.pin_label')}</label>
                  <input type="password" required maxLength={4} value={formData.pin} onChange={e => setFormData({...formData, pin: e.target.value.replace(/\D/g, '')})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
              </div>
              <button type="submit" className="w-full mt-2 bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-xl font-medium shadow-sm transition-all">{t('settings.create_user')}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
