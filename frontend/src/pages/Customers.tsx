import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Search, Plus, UserCircle, History, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Customers() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ full_name: '', phone: '', email: '', address: '', notes: '' });
  
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [history, setHistory] = useState<any>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchCustomers = async () => {
    try {
      const url = search ? `/customers?search=${search}` : '/customers';
      const { data } = await api.get(url);
      setCustomers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/customers', formData);
      setShowModal(false);
      setFormData({ full_name: '', phone: '', email: '', address: '', notes: '' });
      fetchCustomers();
    } catch (err) {
      alert('Failed to save customer');
    }
  };

  const viewHistory = async (customer: any) => {
    setSelectedCustomer(customer);
    setLoadingHistory(true);
    try {
      const { data } = await api.get(`/customers/${customer.id}/history`);
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (showModal) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full flex flex-col justify-center">
        <div className="max-w-4xl mx-auto w-full bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t('customers.new_customer')}</h2>
            <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors">✕</button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('customers.full_name')}</label>
                <input required autoFocus value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('customers.phone')}</label>
                <input required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('customers.email')}</label>
                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('customers.address')}</label>
                <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all custom-scrollbar" rows={2} />
              </div>
            </div>
            
            <div className="pt-6 mt-6 border-t border-outline-variant flex justify-end gap-3">
              <button type="button" onClick={() => setShowModal(false)} className="px-6 py-2.5 font-label-lg text-label-lg font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors">Cancel</button>
              <button type="submit" className="px-6 py-2.5 font-label-lg text-label-lg font-bold bg-primary text-on-primary hover:bg-surface-tint rounded-lg transition-colors shadow-sm">{t('customers.save_customer')}</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden bg-background -mx-margin-desktop -mb-margin-desktop mt-[-32px]">
      {/* List Area */}
      <aside className="w-[320px] lg:w-[380px] bg-surface-bright border-r border-outline-variant flex flex-col h-full flex-shrink-0">
        <div className="p-4 border-b border-outline-variant bg-surface">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t('customers.title')}</h2>
            <button onClick={() => setShowModal(true)} className="w-8 h-8 rounded bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface-variant flex items-center justify-center transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
            <input 
              type="text" 
              placeholder={t('customers.search')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md text-body-md rounded pl-9 pr-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {loading ? (
            <div className="p-8 text-center text-on-surface-variant font-body-md opacity-50">{t('customers.loading')}</div>
          ) : customers.length === 0 ? (
            <div className="p-8 text-center text-on-surface-variant font-body-md opacity-50">{t('customers.no_customers')}</div>
          ) : (
            <div>
              {customers.map(c => (
                <button 
                  key={c.id} 
                  onClick={() => viewHistory(c)}
                  className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${selectedCustomer?.id === c.id ? 'bg-secondary-container/20 border border-primary/20 cursor-default' : 'hover:bg-surface-container border border-transparent'}`}
                >
                  <div className="w-10 h-10 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center font-headline-md text-headline-md font-bold flex-shrink-0">
                    {c.full_name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-body-md text-body-md font-bold text-on-surface truncate">{c.full_name}</h3>
                      {c.total_loyalty_points > 0 && <span className="font-label-sm text-label-sm text-primary font-bold">{c.total_loyalty_points} {t('customers.pts')}</span>}
                    </div>
                    <div className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-2 truncate">
                      <span>{c.phone}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Details Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-surface relative">
        {!selectedCustomer ? (
          <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant opacity-50">
            <UserCircle className="w-20 h-20 mb-4" />
            <p className="font-body-lg">{t('customers.select_customer')}</p>
          </div>
        ) : (
          <>
            <div className="px-8 py-6 border-b border-outline-variant bg-surface-container-lowest sticky top-0 z-10 flex justify-between items-start">
              <div>
                <h1 className="font-display text-display text-primary tracking-tight mb-2">{selectedCustomer.full_name}</h1>
                <div className="flex flex-wrap items-center gap-4 font-body-sm text-on-surface-variant">
                  <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">call</span> {selectedCustomer.phone}</span>
                  {selectedCustomer.email && <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">mail</span> {selectedCustomer.email}</span>}
                  {selectedCustomer.address && <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">location_on</span> {selectedCustomer.address}</span>}
                </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 bg-surface custom-scrollbar">
              {loadingHistory ? (
                <div className="text-center text-on-surface-variant font-body-md opacity-50">{t('customers.loading_history')}</div>
              ) : history ? (
                <div className="space-y-8 max-w-4xl">
                  <section>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4 flex items-center gap-2"><History className="w-5 h-5 text-primary" /> {t('customers.recent_repairs')}</h3>
                    {history.repairs.length === 0 ? <p className="text-on-surface-variant opacity-70 italic font-body-md">{t('customers.no_repairs')}</p> : (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {history.repairs.map((r: any) => (
                          <div key={r.id} className="bg-surface-container-lowest border border-outline-variant p-4 rounded-lg hover:border-primary/50 transition-colors">
                            <div className="flex justify-between items-start mb-2">
                              <span className="font-label-sm text-label-sm text-primary font-bold">#{r.ticket_number}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 bg-surface-container-highest text-on-surface rounded uppercase tracking-wider">{r.status}</span>
                            </div>
                            <h4 className="font-body-md font-bold text-on-surface">{r.device}</h4>
                            <p className="font-body-sm text-on-surface-variant mt-1 line-clamp-2">{r.reported_fault}</p>
                            <p className="font-label-sm text-label-sm text-on-surface-variant opacity-70 mt-3">{new Date(r.created_at).toLocaleDateString()}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                  
                  <section>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-primary" /> {t('customers.recent_transactions')}</h3>
                    {history.transactions.length === 0 ? <p className="text-on-surface-variant opacity-70 italic font-body-md">{t('customers.no_transactions')}</p> : (
                      <div className="space-y-3">
                        {history.transactions.map((t: any) => (
                          <div key={t.id} className="flex items-center justify-between p-4 bg-surface-container-lowest border border-outline-variant rounded-lg">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded bg-surface-container flex items-center justify-center text-on-surface-variant border border-outline-variant">
                                <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                              </div>
                              <div>
                                <h4 className="font-body-md font-bold text-on-surface">{t('customers.invoice')} #{t.invoice_number}</h4>
                                <p className="font-label-sm text-label-sm text-on-surface-variant mt-0.5">{new Date(t.created_at).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-body-md font-bold text-primary">{t.total_amount} DA</div>
                              <div className="font-label-sm text-label-sm text-on-surface-variant mt-0.5 capitalize">{t.type.replace('_', ' ')}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

    </div>
  );
}
