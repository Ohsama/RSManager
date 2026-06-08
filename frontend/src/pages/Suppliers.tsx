import React, { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Search, Truck, FileText, Trash2, Package, Check, HelpCircle, Printer } from 'lucide-react';
import clsx from 'clsx';

export default function Suppliers() {
  const [activeTab, setActiveTab] = useState<'suppliers' | 'purchases'>('suppliers');
  
  // Suppliers State
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<any | null>(null);
  const [supplierPurchases, setSupplierPurchases] = useState<any[]>([]);

  // Supplier Form
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contact_name: '',
    phone: '',
    email: '',
    address: '',
  });

  // Purchases State
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);

  // Purchase Form State
  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: '',
    notes: '',
    items: [] as { inventory_item_id: number; item_name: string; quantity: number; cost_price: number }[],
  });
  
  // Selected Item to Add to Purchase Cart
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [itemQty, setItemQty] = useState<number>(1);
  const [itemPrice, setItemPrice] = useState<number>(0);

  // Quick Add Inventory Item State
  const [showQuickAddModal, setShowQuickAddModal] = useState(false);
  const [quickAddForm, setQuickAddForm] = useState({
    item_type: 'spare_part',
    item_name: '',
    brand: '',
    barcode: '',
    imei_serial: '',
    cost_price: 0,
    retail_price: 0,
    stock_quantity: 0,
    low_stock_threshold: 5,
  });

  const fetchSuppliers = async () => {
    setLoadingSuppliers(true);
    try {
      const { data } = await api.get(`/suppliers?search=${searchQuery}`);
      setSuppliers(data);
    } catch (err) {
      console.error('Failed to fetch suppliers', err);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const fetchPurchases = async () => {
    setLoadingPurchases(true);
    try {
      const { data } = await api.get('/purchases');
      setPurchases(data);
    } catch (err) {
      console.error('Failed to fetch purchases', err);
    } finally {
      setLoadingPurchases(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const { data } = await api.get('/inventory');
      setInventoryItems(data);
    } catch (err) {
      console.error('Failed to fetch inventory', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'suppliers') {
      fetchSuppliers();
    } else {
      fetchPurchases();
      fetchInventory();
    }
  }, [activeTab, searchQuery]);

  const handleSupplierClick = async (supplier: any) => {
    setSelectedSupplier(supplier);
    try {
      const { data } = await api.get(`/suppliers/${supplier.id}/purchases`);
      setSupplierPurchases(data);
    } catch (err) {
      console.error('Failed to fetch supplier purchases', err);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/suppliers', supplierForm);
      setShowSupplierModal(false);
      setSupplierForm({ name: '', contact_name: '', phone: '', email: '', address: '' });
      fetchSuppliers();
    } catch (err) {
      alert('Failed to create supplier profile');
    }
  };

  const handleAddItemToPurchaseCart = () => {
    if (!selectedItemId) return;
    const invItem = inventoryItems.find(i => i.id === parseInt(selectedItemId));
    if (!invItem) return;

    // Check if already in cart
    const existingIndex = purchaseForm.items.findIndex(item => item.inventory_item_id === invItem.id);
    if (existingIndex > -1) {
      const updated = [...purchaseForm.items];
      updated[existingIndex].quantity += itemQty;
      updated[existingIndex].cost_price = itemPrice;
      setPurchaseForm({ ...purchaseForm, items: updated });
    } else {
      setPurchaseForm({
        ...purchaseForm,
        items: [
          ...purchaseForm.items,
          {
            inventory_item_id: invItem.id,
            item_name: invItem.item_name,
            quantity: itemQty,
            cost_price: itemPrice,
          }
        ]
      });
    }

    setSelectedItemId('');
    setItemQty(1);
    setItemPrice(0);
  };

  const handleRemoveItemFromCart = (index: number) => {
    const updated = [...purchaseForm.items];
    updated.splice(index, 1);
    setPurchaseForm({ ...purchaseForm, items: updated });
  };

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseForm.supplier_id) {
      alert('Please select a supplier');
      return;
    }
    if (purchaseForm.items.length === 0) {
      alert('Please add at least one item to purchase');
      return;
    }

    try {
      const payload = {
        supplier_id: parseInt(purchaseForm.supplier_id),
        notes: purchaseForm.notes,
        items: purchaseForm.items.map(item => ({
          inventory_item_id: item.inventory_item_id,
          quantity: item.quantity,
          cost_price: item.cost_price,
        }))
      };
      await api.post('/purchases', payload);
      setShowPurchaseModal(false);
      setPurchaseForm({ supplier_id: '', notes: '', items: [] });
      fetchPurchases();
    } catch (err) {
      alert('Failed to submit purchase order');
    }
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/inventory', quickAddForm);
      // Refresh local inventory list
      await fetchInventory();
      // Auto-select this item
      setSelectedItemId(data.id.toString());
      setItemPrice(0); // Cost price defaults to 0, user enters it
      setShowQuickAddModal(false);
      setQuickAddForm({
        item_type: 'spare_part',
        item_name: '',
        brand: '',
        barcode: '',
        imei_serial: '',
        cost_price: 0,
        retail_price: 0,
        stock_quantity: 0,
        low_stock_threshold: 5,
      });
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to create inventory item');
    }
  };

  const handlePrintPurchase = async (purchaseId: number) => {
    await openPdfInline(`/purchases/${purchaseId}/pdf`);
  };

  const calculateCartTotal = () => {
    return purchaseForm.items.reduce((sum, item) => sum + item.quantity * item.cost_price, 0);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header and Tab Switcher */}
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fournisseurs & Achats</h1>
          <p className="text-slate-500 text-sm">Manage suppliers and stock purchases (Bons d'Achat)</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('suppliers')}
            className={clsx(
              "px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 flex items-center",
              activeTab === 'suppliers' 
                ? "bg-white text-brand-700 shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Truck className="w-4 h-4 mr-2" /> Fournisseurs
          </button>
          <button
            onClick={() => setActiveTab('purchases')}
            className={clsx(
              "px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 flex items-center",
              activeTab === 'purchases' 
                ? "bg-white text-brand-700 shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <FileText className="w-4 h-4 mr-2" /> Bons d'Achat
          </button>
        </div>
      </div>

      {activeTab === 'suppliers' ? (
        /* ==================== TAB 1: SUPPLIERS ==================== */
        <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
          {/* Suppliers Directory List */}
          <div className="w-2/5 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div className="relative flex-1 mr-4">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search suppliers..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border rounded-xl outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <button
                onClick={() => setShowSupplierModal(true)}
                className="bg-brand-600 hover:bg-brand-700 text-white p-2 rounded-xl shadow-sm"
                title="Add Supplier"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loadingSuppliers ? (
                <div className="p-8 flex justify-center"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
              ) : suppliers.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No suppliers found</div>
              ) : (
                suppliers.map(s => (
                  <div
                    key={s.id}
                    onClick={() => handleSupplierClick(s)}
                    className={clsx(
                      "p-4 cursor-pointer transition-all hover:bg-slate-50 flex items-center justify-between",
                      selectedSupplier?.id === s.id && "bg-slate-50 border-l-4 border-brand-600"
                    )}
                  >
                    <div>
                      <h4 className="font-bold text-slate-900">{s.name}</h4>
                      <p className="text-xs text-slate-500">{s.contact_name || 'No contact person'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-slate-700">{s.phone || 'No phone'}</p>
                      <p className="text-[10px] text-slate-400">{s.email || ''}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Supplier Details & Purchase Log */}
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-full">
            {selectedSupplier ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">{selectedSupplier.name}</h2>
                      <p className="text-sm text-slate-500">Contact: {selectedSupplier.contact_name || 'N/A'}</p>
                    </div>
                    <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full border border-emerald-200">
                      Active Supplier
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-6 text-sm text-slate-600">
                    <div>
                      <p className="text-xs text-slate-400 font-semibold uppercase">Phone</p>
                      <p className="font-medium text-slate-800">{selectedSupplier.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-semibold uppercase">Email</p>
                      <p className="font-medium text-slate-800 truncate">{selectedSupplier.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-semibold uppercase">Address</p>
                      <p className="font-medium text-slate-800 truncate">{selectedSupplier.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col overflow-hidden p-6">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center">
                    <FileText className="w-4 h-4 mr-2 text-slate-400" /> Purchases History (Bons d'Achat)
                  </h3>

                  <div className="flex-1 overflow-y-auto space-y-4">
                    {supplierPurchases.length === 0 ? (
                      <div className="text-center py-12 text-slate-400 text-sm">No purchases recorded for this supplier</div>
                    ) : (
                      supplierPurchases.map(order => (
                        <div key={order.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50 hover:bg-slate-100/50 transition-all relative group">
                          <button
                            onClick={() => handlePrintPurchase(order.id)}
                            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-brand-600 rounded bg-white border border-slate-200 hover:shadow-sm"
                            title="Print purchase order PDF"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          
                          <div className="flex justify-between items-start mb-3 pr-8">
                            <div>
                              <p className="text-xs font-bold text-slate-400">#{order.purchase_number}</p>
                              <p className="text-xs text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                            </div>
                            <span className="font-bold text-slate-900">{floatToPrice(order.total_amount)} DA</span>
                          </div>
                          
                          <div className="space-y-1.5 border-t border-slate-200/60 pt-3">
                            {order.items.map((item: any) => (
                              <div key={item.id} className="flex justify-between items-center text-xs text-slate-600">
                                <span>{item.item_name} (x{item.quantity})</span>
                                <span className="font-medium text-slate-700">{floatToPrice(item.cost_price)} DA/unit</span>
                              </div>
                            ))}
                          </div>
                          
                          {order.notes && (
                            <p className="text-[11px] text-slate-400 mt-3 bg-white p-2 rounded border border-slate-100">
                              <strong>Notes:</strong> {order.notes}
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
                <p>Select a supplier from the list to view profile and purchase history</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: PURCHASE ORDERS ==================== */
        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
            <h3 className="font-bold text-slate-800">Bons d'Achat Invoices</h3>
            <button
              onClick={() => {
                setShowPurchaseModal(true);
                // Pre-populate if inventory list is available
                if (inventoryItems.length > 0) {
                  const firstItem = inventoryItems[0];
                  setItemPrice(firstItem.cost_price || 0);
                }
              }}
              className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-xl flex items-center shadow-sm text-sm font-semibold"
            >
              <Plus className="w-4 h-4 mr-2" /> New Purchase Order
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {loadingPurchases ? (
              <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
            ) : purchases.length === 0 ? (
              <div className="text-center py-12 text-slate-400">No purchase invoices recorded yet. Click "New Purchase Order" to log your first purchase!</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {purchases.map(order => (
                  <div key={order.id} className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition-all flex flex-col bg-slate-50/20 relative group">
                    <button
                      onClick={() => handlePrintPurchase(order.id)}
                      className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-brand-600 rounded bg-white border border-slate-200 hover:shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Print purchase order PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    
                    <div className="flex justify-between items-start mb-4 pr-6">
                      <div>
                        <span className="text-xs font-bold text-slate-400">#{order.purchase_number}</span>
                        <h4 className="font-bold text-slate-900 mt-1">{order.supplier_name}</h4>
                        <p className="text-[11px] text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                        COMPLETED
                      </span>
                    </div>

                    <div className="flex-1 space-y-2 border-t border-b border-slate-100 py-4 my-2">
                      {order.items.map((item: any) => (
                        <div key={item.id} className="flex justify-between text-xs text-slate-700">
                          <span className="truncate max-w-[180px]">{item.item_name} <span className="text-slate-400 font-semibold">x{item.quantity}</span></span>
                          <span className="font-medium">{floatToPrice(item.cost_price)} DA</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-xs text-slate-500">Total Purchase</span>
                      <span className="font-extrabold text-slate-900 text-md">{floatToPrice(order.total_amount)} DA</span>
                    </div>

                    {order.notes && (
                      <p className="text-[10px] text-slate-400 bg-slate-100 p-2 rounded mt-3 italic">
                        "{order.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Supplier Modal */}
      {showSupplierModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Add Supplier Profile</h2>
              <button onClick={() => setShowSupplierModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleCreateSupplier} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company / Supplier Name</label>
                <input
                  required
                  type="text"
                  placeholder="Grosiste Algiers SpareParts"
                  value={supplierForm.name}
                  onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Contact Person</label>
                <input
                  type="text"
                  placeholder="Ahmed Malik"
                  value={supplierForm.contact_name}
                  onChange={e => setSupplierForm({ ...supplierForm, contact_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="0550123456"
                  value={supplierForm.phone}
                  onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="contact@supplier.com"
                  value={supplierForm.email}
                  onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <textarea
                  placeholder="El Harrach, Algiers"
                  value={supplierForm.address}
                  onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-xl font-medium shadow-sm transition-all mt-4"
              >
                Create Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Order Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">Record Purchase Invoice (Stock In)</h2>
              <button onClick={() => setShowPurchaseModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 flex flex-col md:flex-row gap-6">
              {/* Left Column: Form & Cart */}
              <div className="flex-1 flex flex-col min-w-0">
                <h4 className="font-bold text-slate-800 text-sm mb-3">Invoice Details</h4>
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Select Supplier</label>
                    <select
                      required
                      value={purchaseForm.supplier_id}
                      onChange={e => setPurchaseForm({ ...purchaseForm, supplier_id: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="">Choose a Supplier...</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Purchase Invoice Notes</label>
                    <input
                      type="text"
                      placeholder="Invoice #1092 - Accessories Batch"
                      value={purchaseForm.notes}
                      onChange={e => setPurchaseForm({ ...purchaseForm, notes: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="flex-1 flex flex-col min-h-0">
                  <h4 className="font-bold text-slate-800 text-sm mb-2">Purchased Items list</h4>
                  <div className="flex-1 min-h-[150px] border border-dashed rounded-xl p-3 bg-slate-50/50 overflow-y-auto space-y-2">
                    {purchaseForm.items.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">Cart is empty. Add parts from the right panel.</div>
                    ) : (
                      purchaseForm.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg border border-slate-100 shadow-sm">
                          <div className="min-w-0 flex-1 pr-3">
                            <p className="text-xs font-bold text-slate-800 truncate">{item.item_name}</p>
                            <p className="text-[10px] text-slate-400">Qty: {item.quantity} | Cost: {floatToPrice(item.cost_price)} DA</p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <span className="text-xs font-bold text-slate-900">{floatToPrice(item.quantity * item.cost_price)} DA</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveItemFromCart(idx)}
                              className="text-red-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Inventory Selector */}
              <div className="w-full md:w-96 bg-slate-50 p-5 rounded-xl border border-slate-200 shrink-0 flex flex-col">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm flex items-center">
                    <Package className="w-4 h-4 mr-1.5 text-slate-400" /> Add to Order
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowQuickAddModal(true)}
                    className="text-xs font-bold text-brand-600 hover:text-brand-800 hover:underline flex items-center"
                  >
                    <Plus className="w-3.5 h-3.5 mr-0.5" /> New Item
                  </button>
                </div>
                
                <div className="space-y-4 flex-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Select Piece / Accessory</label>
                    <select
                      value={selectedItemId}
                      onChange={e => {
                        setSelectedItemId(e.target.value);
                        const item = inventoryItems.find(i => i.id === parseInt(e.target.value));
                        if (item) {
                          setItemPrice(item.cost_price || 0);
                        }
                      }}
                      className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="">Select Item...</option>
                      {inventoryItems.map(i => (
                        <option key={i.id} value={i.id}>
                          {i.item_name} ({i.stock_quantity} in stock)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={itemQty}
                        onChange={e => setItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Cost Price (DA)</label>
                      <input
                        type="number"
                        min="0"
                        value={itemPrice}
                        onChange={e => setItemPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddItemToPurchaseCart}
                    disabled={!selectedItemId}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold py-2.5 px-3 rounded-lg shadow transition-colors flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add to Order list
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <p className="text-xs text-slate-500">Total Purchase Value</p>
                <p className="text-xl font-extrabold text-slate-900">{floatToPrice(calculateCartTotal())} DA</p>
              </div>
              <button
                onClick={handleCreatePurchase}
                className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-semibold shadow-sm flex items-center transition-colors"
              >
                <Check className="w-5 h-5 mr-2" /> Confirm & Stock-In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Inventory Modal */}
      {showQuickAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-md font-bold text-slate-900">Quick Create Inventory Item</h3>
              <button onClick={() => setShowQuickAddModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleQuickAddSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Item Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. iPhone 13 Pro Screen"
                  value={quickAddForm.item_name}
                  onChange={e => setQuickAddForm({ ...quickAddForm, item_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Type</label>
                  <select
                    value={quickAddForm.item_type}
                    onChange={e => setQuickAddForm({ ...quickAddForm, item_type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="spare_part">Spare Part</option>
                    <option value="retail">Retail</option>
                    <option value="used_phone">Used Phone</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Brand</label>
                  <input
                    type="text"
                    placeholder="e.g. Apple"
                    value={quickAddForm.brand}
                    onChange={e => setQuickAddForm({ ...quickAddForm, brand: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Barcode (Optional)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank"
                    value={quickAddForm.barcode}
                    onChange={e => setQuickAddForm({ ...quickAddForm, barcode: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">IMEI/Serial (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Serial code"
                    value={quickAddForm.imei_serial}
                    onChange={e => setQuickAddForm({ ...quickAddForm, imei_serial: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Retail Price (DA)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="Selling Price"
                    value={quickAddForm.retail_price || ''}
                    onChange={e => setQuickAddForm({ ...quickAddForm, retail_price: Math.max(0, parseInt(e.target.value) || 0) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Low stock limit</label>
                  <input
                    type="number"
                    min="1"
                    value={quickAddForm.low_stock_threshold}
                    onChange={e => setQuickAddForm({ ...quickAddForm, low_stock_threshold: Math.max(1, parseInt(e.target.value) || 5) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all mt-4"
              >
                Create Item Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Utility to format prices
function floatToPrice(val: any) {
  const num = parseFloat(val) || 0;
  return num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
