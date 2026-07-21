import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Plus, Search, Truck, Trash2, Package } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function Suppliers() {
  const { t } = useTranslation();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<any | null>(null);
  const [supplierPurchases, setSupplierPurchases] = useState<any[]>([]);

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contact_name: '',
    phone: '',
    email: '',
    address: '',
  });

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/suppliers?search=${searchQuery}`);
      setSuppliers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [searchQuery]);

  const handleSupplierClick = async (supplier: any) => {
    setSelectedSupplier(supplier);
    try {
      const { data } = await api.get(`/suppliers/${supplier.id}/purchases`);
      setSupplierPurchases(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/suppliers', supplierForm);
      setShowSupplierModal(false);
      setSupplierForm({ name: '', contact_name: '', phone: '', email: '', address: '' });
      await fetchSuppliers();
    } catch (err) {
      alert('Failed to create supplier profile');
    }
  };

  const handleDeleteSupplier = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this supplier?")) return;
    try {
      await api.delete(`/suppliers/${id}`);
      if (selectedSupplier?.id === id) {
        setSelectedSupplier(null);
        setSupplierPurchases([]);
      }
      fetchSuppliers();
    } catch (err) {
      alert('Failed to delete supplier');
    }
  };

  if (showSupplierModal) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 h-full flex flex-col justify-center">
        <div className="max-w-4xl mx-auto w-full bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t('suppliers.add_supplier')}</h2>
            <button onClick={() => setShowSupplierModal(false)} className="w-8 h-8 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors">✕</button>
          </div>
          
          <form onSubmit={handleCreateSupplier} className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('suppliers.company_name')}</label>
                <input required type="text" value={supplierForm.name} onChange={(e) => setSupplierForm({...supplierForm, name: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="e.g. Ouedkniss Parts LLC" />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('suppliers.contact_person')}</label>
                <input type="text" value={supplierForm.contact_name} onChange={(e) => setSupplierForm({...supplierForm, contact_name: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('suppliers.phone_number')}</label>
                <input type="tel" value={supplierForm.phone} onChange={(e) => setSupplierForm({...supplierForm, phone: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('suppliers.email')}</label>
                <input type="email" value={supplierForm.email} onChange={(e) => setSupplierForm({...supplierForm, email: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
              <div className="col-span-2">
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">{t('suppliers.address')}</label>
                <input type="text" value={supplierForm.address} onChange={(e) => setSupplierForm({...supplierForm, address: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
            </div>
            <div className="pt-6 mt-6 border-t border-outline-variant flex justify-end gap-3">
              <button type="button" onClick={() => setShowSupplierModal(false)} className="px-6 py-2.5 font-label-lg text-label-lg font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors">{t('suppliers.cancel')}</button>
              <button type="submit" className="px-6 py-2.5 font-label-lg text-label-lg font-bold bg-primary text-on-primary hover:bg-surface-tint rounded-lg transition-colors shadow-sm">{t('suppliers.create_supplier')}</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-8 bg-slate-50/50">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">{t('suppliers.title')}</h1>
          <p className="text-slate-500 mt-1 font-medium">{t('suppliers.subtitle')}</p>
        </div>
        <button 
          onClick={() => setShowSupplierModal(true)} 
          className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl flex items-center shadow-sm font-semibold transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" /> {t('suppliers.new_supplier')}
        </button>
      </div>

      <div className="flex-1 flex gap-8 h-[calc(100vh-12rem)]">
        {/* Left Column: Supplier List */}
        <div className="w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 flex items-center bg-slate-50/50 shrink-0">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                placeholder={t('suppliers.search')} 
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-shadow"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
            ) : suppliers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">{t('suppliers.no_suppliers')}</div>
            ) : (
              suppliers.map((supplier) => (
                <div 
                  key={supplier.id} 
                  onClick={() => handleSupplierClick(supplier)}
                  className={clsx(
                    "p-4 rounded-xl mb-2 cursor-pointer transition-all border-2 group",
                    selectedSupplier?.id === supplier.id 
                      ? "bg-brand-50 border-brand-500 shadow-sm" 
                      : "bg-white border-transparent hover:border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <div className="flex justify-between items-start">
                    <div className="font-bold text-slate-800">{supplier.name}</div>
                    <button 
                      onClick={(e) => handleDeleteSupplier(e, supplier.id)}
                      className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-sm text-slate-500 mt-1 flex items-center">
                    <Truck className="w-3 h-3 mr-1" />
                    {supplier.contact_name || t('suppliers.no_contact')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Supplier Details & Purchases */}
        <div className="w-2/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
            <h3 className="font-bold text-slate-800">{t('suppliers.profile_history')}</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-6">
            {selectedSupplier ? (
              <div className="space-y-8">
                {/* Profile Header */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 flex items-start gap-6">
                  <div className="w-16 h-16 bg-brand-100 text-brand-700 rounded-2xl flex items-center justify-center shrink-0">
                    <Truck className="w-8 h-8" />
                  </div>
                  <div className="grid grid-cols-2 gap-6 flex-1">
                    <div>
                      <h2 className="text-2xl font-black text-slate-800 tracking-tight">{selectedSupplier.name}</h2>
                      <p className="text-slate-500 mt-1 font-medium">{selectedSupplier.contact_name}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm"><strong>{t('suppliers.phone')}</strong> {selectedSupplier.phone || 'N/A'}</p>
                      <p className="text-sm"><strong>{t('suppliers.email')}</strong> {selectedSupplier.email || 'N/A'}</p>
                      <p className="text-sm"><strong>{t('suppliers.address')}</strong> {selectedSupplier.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Purchase History */}
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                    <Package className="w-5 h-5 mr-2 text-slate-400" />
                    {t('suppliers.recent_orders')}
                  </h3>
                  <div className="space-y-4">
                    {supplierPurchases.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                        {t('suppliers.no_history')}
                      </div>
                    ) : (
                      supplierPurchases.map(order => (
                        <div key={order.id} className="border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <span className="font-bold text-slate-800">#{order.purchase_number}</span>
                              <p className="text-xs text-slate-500 mt-0.5">{new Date(order.created_at).toLocaleString()}</p>
                            </div>
                            <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2 py-1 rounded">
                              {order.items?.length || 0} {t('suppliers.items')}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-50">
                            {order.items?.slice(0, 4).map((item: any) => (
                              <div key={item.id} className="text-sm text-slate-600 flex justify-between bg-slate-50 p-1.5 rounded">
                                <span className="truncate pr-2">{item.inventory_item_name}</span>
                                <span className="font-medium shrink-0">{item.quantity}x</span>
                              </div>
                            ))}
                          </div>
                          
                          {order.notes && (
                            <p className="text-[11px] text-slate-400 mt-3 bg-white p-2 rounded border border-slate-100">
                              <strong>{t('suppliers.notes')}</strong> {order.notes}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
                <Truck className="w-12 h-12 text-slate-300 mb-3" />
                <p>{t('suppliers.select_supplier')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
