import React, { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Search, Edit2, Trash2, ArrowUp, ArrowDown, Eye, Printer } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Inventory() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [itemType, setItemType] = useState('');

  const isReadOnly = user?.role === 'cashier' || user?.role === 'technician';

  // Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedItemHistory, setSelectedItemHistory] = useState<any>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    item_type: 'retail',
    item_name: '',
    brand: '',
    barcode: '',
    imei_serial: '',
    cost_price: 0,
    retail_price: 0,
    stock_quantity: 0,
    low_stock_threshold: 5,
  });

  const fetchItems = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (itemType) params.append('item_type', itemType);
      
      const { data } = await api.get(`/inventory?${params.toString()}`);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, itemType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/inventory/${editingId}`, formData);
      } else {
        await api.post('/inventory', formData);
      }
      setShowModal(false);
      fetchItems();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to save item');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await api.delete(`/inventory/${id}`);
      fetchItems();
    } catch (err) {
      console.error(err);
      alert('Failed to delete');
    }
  };

  const handleStockAdjust = async (id: number, delta: number) => {
    try {
      await api.post(`/inventory/${id}/adjust-stock`, { quantity_delta: delta, reason: 'Manual adjustment' });
      fetchItems();
    } catch (err) {
      console.error(err);
      alert('Stock adjustment failed');
    }
  };

  const openNew = () => {
    setEditingId(null);
    setFormData({
      item_type: 'retail', item_name: '', brand: '', barcode: '', imei_serial: '',
      cost_price: 0, retail_price: 0, stock_quantity: 0, low_stock_threshold: 5
    });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditingId(item.id);
    setFormData({
      item_type: item.item_type, item_name: item.item_name, brand: item.brand || '', 
      barcode: item.barcode || '', imei_serial: item.imei_serial || '',
      cost_price: item.cost_price, retail_price: item.retail_price, 
      stock_quantity: item.stock_quantity, low_stock_threshold: item.low_stock_threshold
    });
    setShowModal(true);
  };

  const openDetails = async (itemId: number) => {
    setShowDetailsModal(true);
    setHistoryLoading(true);
    try {
      const { data } = await api.get(`/inventory/${itemId}/history`);
      setSelectedItemHistory(data);
    } catch (err) {
      console.error('Failed to load item history', err);
      alert('Failed to load stock history');
      setShowDetailsModal(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const printBarcode = async (itemId: number) => {
    await openPdfInline(`/inventory/${itemId}/barcode/pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
          <p className="text-slate-500 text-sm">Manage stock, parts, and devices.</p>
        </div>
        {!isReadOnly && (
          <button onClick={openNew} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm">
            <Plus className="w-4 h-4 mr-2" /> Add Item
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 border-b border-slate-200 flex space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name, barcode, IMEI..." 
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select 
            value={itemType} 
            onChange={e => setItemType(e.target.value)}
            className="border border-slate-300 rounded-lg px-4 py-2 outline-none focus:border-brand-500"
          >
            <option value="">All Types</option>
            <option value="retail">Retail</option>
            <option value="spare_part">Spare Part</option>
            <option value="used_phone">Used Phone</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <th className="px-6 py-3 font-medium">Item Details</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium text-right">Price (DA)</th>
                <th className="px-6 py-3 font-medium text-center">Stock</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">No items found.</td></tr>
              ) : items.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{item.item_name}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {item.brand && <span className="mr-2">Brand: {item.brand}</span>}
                      {item.barcode && <span className="mr-2">Code: {item.barcode}</span>}
                      {item.imei_serial && <span className="mr-2">IMEI/Serial: {item.imei_serial}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm capitalize text-slate-600">
                    {item.item_type.replace('_', ' ')}
                  </td>
                  <td className="px-6 py-4 text-sm text-right text-slate-900 font-medium">
                    {item.retail_price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    {isReadOnly ? (
                      <div className="text-center">
                        <span className={`font-bold w-8 text-center px-3 py-1.5 rounded-lg ${item.stock_quantity <= item.low_stock_threshold ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-900'}`}>
                          {item.stock_quantity}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-2">
                        <button onClick={() => handleStockAdjust(item.id, -1)} className="p-1 hover:bg-slate-200 rounded text-slate-500">
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <span className={`font-bold w-8 text-center ${item.stock_quantity <= item.low_stock_threshold ? 'text-red-600' : 'text-slate-900'}`}>
                          {item.stock_quantity}
                        </span>
                        <button onClick={() => handleStockAdjust(item.id, 1)} className="p-1 hover:bg-slate-200 rounded text-slate-500">
                          <ArrowUp className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    {item.allocated_quantity > 0 && (
                      <div className="text-[10px] text-center text-amber-600 mt-1">({item.allocated_quantity} allocated)</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right space-x-1">
                    <button 
                      onClick={() => openDetails(item.id)} 
                      className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors inline-flex items-center justify-center"
                      title="Stock History & Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {item.barcode && (
                      <button 
                        onClick={() => printBarcode(item.id)} 
                        className="p-1.5 text-slate-400 hover:text-brand-600 transition-colors inline-flex items-center justify-center"
                        title="Print Barcode Ticket"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    )}
                    {!isReadOnly && (
                      <>
                        <button 
                          onClick={() => openEdit(item)} 
                          className="p-1.5 text-slate-400 hover:text-brand-600 transition-colors inline-flex items-center justify-center"
                          title="Edit Item"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)} 
                          className="p-1.5 text-slate-400 hover:text-red-600 transition-colors inline-flex items-center justify-center"
                          title="Delete Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details & Stock History Modal */}
      {showDetailsModal && selectedItemHistory && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedItemHistory.item_name}</h2>
                <p className="text-slate-500 text-xs mt-1">
                  Brand: {selectedItemHistory.brand || 'N/A'} • Barcode: {selectedItemHistory.barcode || 'N/A'} {selectedItemHistory.imei_serial ? ` • IMEI: ${selectedItemHistory.imei_serial}` : ''}
                </p>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase">Total Stock</p>
                  <p className="text-2xl font-bold text-slate-800">{selectedItemHistory.stock_quantity}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase">Allocated (Repairs)</p>
                  <p className="text-2xl font-bold text-amber-600">{selectedItemHistory.allocated_quantity}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-semibold uppercase">Available for Sale</p>
                  <p className="text-2xl font-bold text-emerald-600">{selectedItemHistory.stock_quantity - selectedItemHistory.allocated_quantity}</p>
                </div>
              </div>

              {/* History Timeline */}
              <div>
                <h3 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wider">Stock History Timeline</h3>
                {historyLoading ? (
                  <div className="flex justify-center p-6"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
                ) : (!selectedItemHistory.history || selectedItemHistory.history.length === 0) ? (
                  <p className="text-slate-400 text-sm italic p-4 text-center">No purchase, sales, or repair logs found for this item.</p>
                ) : (
                  <div className="space-y-4 border-l-2 border-slate-100 pl-6 ml-3 relative">
                    {selectedItemHistory.history.map((event: any, idx: number) => {
                      let title = '';
                      let details = '';
                      let dotColor = 'bg-slate-300';
                      
                      if (event.type === 'purchase') {
                        title = `Stock Purchased from ${event.supplier_name || 'Supplier'}`;
                        details = `Invoice #${event.purchase_number} • Added +${event.quantity} units @ ${event.price.toLocaleString()} DA (Cost)`;
                        dotColor = 'bg-emerald-500 ring-4 ring-emerald-50';
                      } else if (event.type === 'sale') {
                        title = `Sold to Client`;
                        details = `Invoice #${event.invoice_number} • Deducted -${event.quantity} units @ ${event.price.toLocaleString()} DA (Retail)`;
                        dotColor = 'bg-blue-500 ring-4 ring-blue-50';
                      } else if (event.type === 'repair') {
                        title = `Allocated to Repair Ticket`;
                        details = `Ticket #${event.ticket_number} • Deducted -${event.quantity} units @ ${event.price.toLocaleString()} DA (Cost)`;
                        dotColor = 'bg-amber-500 ring-4 ring-amber-50';
                      }

                      return (
                        <div key={idx} className="relative">
                          <div className={`absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full ${dotColor}`}></div>
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-sm font-bold text-slate-800">{title}</h4>
                              <p className="text-xs text-slate-500 mt-1">{details}</p>
                            </div>
                            <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                              {new Date(event.date).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={() => setShowDetailsModal(false)} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg font-medium text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">{editingId ? 'Edit Item' : 'New Item'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Item Name</label>
                  <input required value={formData.item_name} onChange={e => setFormData({...formData, item_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={formData.item_type} onChange={e => setFormData({...formData, item_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500">
                    <option value="retail">Retail</option>
                    <option value="spare_part">Spare Part</option>
                    <option value="used_phone">Used Phone</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Brand</label>
                  <input value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. Apple" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Barcode (leave blank to auto-generate)</label>
                  <input value={formData.barcode} onChange={e => setFormData({...formData, barcode: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. 190198001029" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">IMEI / Serial (Optional)</label>
                  <input value={formData.imei_serial} onChange={e => setFormData({...formData, imei_serial: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" placeholder="e.g. 359102983019827" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cost Price (DA)</label>
                  <input type="number" required min="0" value={formData.cost_price} onChange={e => setFormData({...formData, cost_price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Retail Price (DA)</label>
                  <input type="number" required min="0" value={formData.retail_price} onChange={e => setFormData({...formData, retail_price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                {!editingId && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Initial Stock</label>
                    <input type="number" required min="0" value={formData.stock_quantity} onChange={e => setFormData({...formData, stock_quantity: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Low Stock Threshold</label>
                  <input type="number" required min="0" value={formData.low_stock_threshold} onChange={e => setFormData({...formData, low_stock_threshold: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
              </div>
              <div className="pt-4 flex space-x-3">
                <button type="submit" className="flex-1 bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-xl font-medium shadow-sm transition-all">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
