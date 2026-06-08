import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Users, Search, Plus, UserCircle, History, Clock } from 'lucide-react';

export default function Customers() {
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

  return (
    <div className="flex h-[calc(100vh-8rem)] space-x-6">
      {/* List Area */}
      <div className="w-1/3 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900 flex items-center"><Users className="w-5 h-5 mr-2 text-brand-600"/> Customers</h2>
            <button onClick={() => setShowModal(true)} className="text-brand-600 hover:bg-brand-50 p-2 rounded-lg transition">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search names or phones..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-1 focus:ring-brand-500 outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-400">Loading...</div>
          ) : customers.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No customers found.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {customers.map(c => (
                <button 
                  key={c.id} 
                  onClick={() => viewHistory(c)}
                  className={`w-full text-left p-4 hover:bg-slate-50 transition ${selectedCustomer?.id === c.id ? 'bg-brand-50 border-l-4 border-brand-500' : ''}`}
                >
                  <p className="font-bold text-slate-900">{c.full_name}</p>
                  <p className="text-sm text-slate-500">{c.phone}</p>
                  {c.total_loyalty_points > 0 && <p className="text-xs text-amber-600 font-medium mt-1">{c.total_loyalty_points} Points</p>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Details Area */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col">
        {!selectedCustomer ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <UserCircle className="w-20 h-20 mb-4 text-slate-200" />
            <p className="text-lg">Select a customer to view their history</p>
          </div>
        ) : (
          <>
            <div className="p-6 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
              <h1 className="text-3xl font-bold text-slate-900">{selectedCustomer.full_name}</h1>
              <div className="mt-2 text-slate-600 space-y-1">
                <p>Phone: <span className="font-medium text-slate-900">{selectedCustomer.phone}</span></p>
                {selectedCustomer.email && <p>Email: <span className="font-medium text-slate-900">{selectedCustomer.email}</span></p>}
                {selectedCustomer.address && <p>Address: <span className="font-medium text-slate-900">{selectedCustomer.address}</span></p>}
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              {loadingHistory ? (
                <div className="text-center text-slate-400">Loading history...</div>
              ) : history ? (
                <div className="space-y-8">
                  <section>
                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center"><History className="w-5 h-5 mr-2" /> Recent Repairs</h3>
                    {history.repairs.length === 0 ? <p className="text-slate-500 italic">No repair history.</p> : (
                      <div className="grid gap-4">
                        {history.repairs.map((r: any) => (
                          <div key={r.id} className="p-4 border border-slate-200 rounded-xl">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-brand-600">#{r.ticket_number}</span>
                              <span className="text-xs font-bold px-2 py-1 bg-slate-100 rounded text-slate-600 uppercase">{r.status}</span>
                            </div>
                            <p className="font-medium mt-1">{r.device}</p>
                            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{r.reported_fault}</p>
                            <p className="text-xs text-slate-400 mt-3">{new Date(r.created_at).toLocaleDateString()}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                  
                  <section>
                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center"><Clock className="w-5 h-5 mr-2" /> Recent Transactions</h3>
                    {history.transactions.length === 0 ? <p className="text-slate-500 italic">No purchase history.</p> : (
                      <div className="space-y-2">
                        {history.transactions.map((t: any) => (
                          <div key={t.id} className="p-3 bg-slate-50 rounded-xl flex justify-between items-center border border-slate-100">
                            <div>
                              <p className="font-medium">{t.invoice_number}</p>
                              <p className="text-xs text-slate-500">{new Date(t.created_at).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-emerald-600">{t.total_amount} DA</p>
                              <p className="text-xs text-slate-500 capitalize">{t.type.replace('_', ' ')}</p>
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

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-900">New Customer</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required autoFocus value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                <input required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email (Optional)</label>
                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address (Optional)</label>
                <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={2} />
              </div>
              <button type="submit" className="w-full mt-2 bg-brand-600 hover:bg-brand-700 text-white py-2 rounded-lg font-medium">Save Customer</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
