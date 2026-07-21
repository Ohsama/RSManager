import { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Minus, Search, Edit2, Trash2, Eye, Printer, Package, Smartphone, Wrench } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import InventoryItemForm from '../components/InventoryItemForm';
import { useTranslation } from 'react-i18next';

export default function Inventory() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [itemType, setItemType] = useState('');

  const [sortByLowStock, setSortByLowStock] = useState(false);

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
    compatibility_device_ids: [] as number[],
  });

  const fetchItems = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (itemType) params.append('item_type', itemType);

      const itemsRes = await api.get(`/inventory?${params.toString()}`);
      setItems(itemsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, itemType]);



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
      cost_price: 0, retail_price: 0, stock_quantity: 0, low_stock_threshold: 5,
      compatibility_device_ids: []
    });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditingId(item.id);
    setFormData({
      item_type: item.item_type, item_name: item.item_name, brand: item.brand || '', 
      barcode: item.barcode || '', imei_serial: item.imei_serial || '',
      cost_price: item.cost_price, retail_price: item.retail_price, 
      stock_quantity: item.stock_quantity, low_stock_threshold: item.low_stock_threshold,
      compatibility_device_ids: item.compatibility_device_ids || []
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

  if (showModal) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        <InventoryItemForm 
          editingId={editingId} 
          initialData={formData} 
          onSuccess={() => {
            setShowModal(false);
            fetchItems();
          }} 
          onCancel={() => setShowModal(false)} 
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-display text-primary tracking-tight">{t('inventory.title')}</h2>
      </div>

      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-6 p-4 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="relative min-w-[200px] flex-1 xl:flex-none">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
            <input 
              type="text" 
              placeholder={t('inventory.search')}
              className="w-full pl-9 pr-4 py-1.5 bg-surface border border-outline-variant rounded font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="relative min-w-[180px]">
            <select 
              value={itemType} 
              onChange={e => setItemType(e.target.value)}
              className="w-full px-3 py-1.5 bg-surface border border-outline-variant rounded font-body-md text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary appearance-none cursor-pointer outline-none"
            >
              <option value="">{t('inventory.all_types')}</option>
              <option value="retail">{t('inventory.retail')}</option>
              <option value="spare_part">{t('inventory.spare_part')}</option>
              <option value="phone">{t('inventory.phone')}</option>
            </select>
          </div>
          <label className="flex items-center space-x-2 text-sm font-medium text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded border border-outline-variant cursor-pointer hover:bg-surface-container transition-colors">
            <input 
              type="checkbox" 
              checked={sortByLowStock} 
              onChange={(e) => setSortByLowStock(e.target.checked)}
              className="rounded text-primary focus:ring-primary w-4 h-4 bg-surface-container border-outline-variant"
            />
            <span className="font-label-sm">{t('inventory.low_stock_first')}</span>
          </label>
        </div>
        
        {!isReadOnly && (
          <button onClick={openNew} className="bg-primary hover:bg-surface-tint text-on-primary font-label-sm text-label-sm font-bold py-2 px-4 rounded-lg flex items-center shadow-sm transition-all border-b-2 border-primary-container active:border-b-0 active:translate-y-[2px]">
            <Plus className="w-4 h-4 mr-2" /> {t('inventory.add_item')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
        {loading ? (
          <div className="col-span-full p-8 text-center text-on-surface-variant opacity-50 bg-surface-container-lowest rounded-xl border border-outline-variant">{t('inventory.loading')}</div>
        ) : items.length === 0 ? (
          <div className="col-span-full p-8 text-center text-on-surface-variant opacity-50 bg-surface-container-lowest rounded-xl border border-outline-variant">{t('inventory.no_items')}</div>
        ) : [...items].sort((a, b) => {
            if (!sortByLowStock) return 0;
            const aLow = a.stock_quantity <= a.low_stock_threshold;
            const bLow = b.stock_quantity <= b.low_stock_threshold;
            if (aLow && !bLow) return -1;
            if (!aLow && bLow) return 1;
            return a.stock_quantity - b.stock_quantity;
        }).map(item => (
          <div key={item.id} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm hover:shadow-md transition-all group flex flex-col relative overflow-hidden">
            {item.stock_quantity <= item.low_stock_threshold && (
              <div className="absolute top-0 right-0 w-2 h-full bg-error pointer-events-none"></div>
            )}
            <div className="flex justify-between items-start mb-3">
              <div className="w-12 h-12 bg-surface-container rounded-lg flex items-center justify-center flex-shrink-0 text-on-surface-variant group-hover:text-primary transition-colors border border-outline-variant">
                {item.item_type === 'retail' && <Package className="w-6 h-6" />}
                {item.item_type === 'phone' && <Smartphone className="w-6 h-6" />}
                {item.item_type === 'spare_part' && <Wrench className="w-6 h-6" />}
              </div>
              <span className="bg-surface-container-high border border-outline-variant text-on-surface px-2.5 py-1 rounded-full font-label-sm text-[10px] font-bold tracking-wide uppercase">
                {item.item_type === 'spare_part' ? t('inventory.spare_part') : item.item_type === 'phone' ? t('inventory.phone') : t('inventory.retail')}
              </span>
            </div>
            
            <h3 className="font-body-lg font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-2 mb-1">{item.item_name}</h3>
            
            <div className="font-label-sm text-on-surface-variant flex flex-wrap gap-x-2 gap-y-1 items-center mb-4 text-[11px]">
              {item.brand && <span>{item.brand}</span>}
              {item.barcode && <><span>•</span><span className="font-mono">{item.barcode}</span></>}
              {item.imei_serial && <><span>•</span><span>IMEI: {item.imei_serial}</span></>}
            </div>

            <div className="mt-auto border-t border-outline-variant/50 pt-3">
              <div className="flex justify-between items-end mb-3">
                <div>
                  <div className="font-label-sm text-on-surface-variant opacity-70 mb-0.5 text-[10px] uppercase tracking-wider">{t('inventory.retail_price')}</div>
                  <div className="font-headline-sm font-bold text-on-surface">{item.retail_price.toLocaleString()} DA</div>
                  {!isReadOnly && <div className="font-label-sm text-on-surface-variant text-[10px]">{t('inventory.cost')}: {item.cost_price.toLocaleString()} DA</div>}
                </div>
                
                <div className="flex flex-col items-end">
                  <div className="font-label-sm text-on-surface-variant opacity-70 mb-0.5 text-[10px] uppercase tracking-wider">{t('inventory.stock')}</div>
                  {isReadOnly ? (
                    <span className={`font-body-md font-black flex items-center gap-1 px-2 py-0.5 rounded border ${item.stock_quantity <= item.low_stock_threshold ? 'text-error bg-error-container/20 border-error/30' : 'text-on-surface bg-surface-container border-outline-variant'}`}>
                      {item.stock_quantity <= item.low_stock_threshold && <span className="material-symbols-outlined text-[14px]">warning</span>}
                      {item.stock_quantity}
                    </span>
                  ) : (
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1 bg-surface-container rounded border border-outline-variant p-0.5">
                        <button onClick={() => handleStockAdjust(item.id, -1)} className="w-6 h-6 rounded hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors"><Minus className="w-3 h-3" /></button>
                        <span className={`font-body-md font-black w-6 text-center text-[13px] ${item.stock_quantity <= item.low_stock_threshold ? 'text-error' : 'text-on-surface'}`}>{item.stock_quantity}</span>
                        <button onClick={() => handleStockAdjust(item.id, 1)} className="w-6 h-6 rounded hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors"><Plus className="w-3 h-3" /></button>
                      </div>
                      {item.allocated_quantity > 0 && (
                        <div className="text-[10px] text-amber-500 mt-1 font-medium">{item.allocated_quantity} {t('inventory.allocated')}</div>
                      )}
                    </div>
                  )}
                  <div className="font-label-sm text-on-surface-variant text-[9px] mt-0.5">{t('inventory.min')}: {item.low_stock_threshold}</div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant/30">
                <button onClick={() => openDetails(item.id)} className="flex-1 py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors shadow-sm" title="Stock History"><Eye className="w-4 h-4" /></button>
                {item.barcode && (
                  <button onClick={() => printBarcode(item.id)} className="flex-1 py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors shadow-sm" title="Print Barcode"><Printer className="w-4 h-4" /></button>
                )}
                {!isReadOnly && (
                  <>
                    <button onClick={() => openEdit(item)} className="flex-1 py-1.5 rounded bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface-variant flex items-center justify-center transition-colors shadow-sm" title="Edit Item"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(item.id)} className="flex-1 py-1.5 rounded bg-error-container hover:bg-error hover:text-on-error text-error flex items-center justify-center transition-colors shadow-sm" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Details & Stock History Modal */}
      {showDetailsModal && selectedItemHistory && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] border border-outline-variant animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface">{selectedItemHistory.item_name}</h2>
                <p className="text-on-surface-variant font-label-sm mt-1">
                  Brand: {selectedItemHistory.brand || 'N/A'} • Barcode: {selectedItemHistory.barcode || 'N/A'} {selectedItemHistory.imei_serial ? ` • IMEI: ${selectedItemHistory.imei_serial}` : ''}
                </p>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="w-8 h-8 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors">✕</button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar bg-surface">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 bg-surface-container-lowest p-4 rounded-xl border border-outline-variant text-center">
                <div>
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase mb-1">{t('inventory.total_stock')}</p>
                  <p className="font-display text-display text-on-surface">{selectedItemHistory.stock_quantity}</p>
                </div>
                <div>
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase mb-1">{t('inventory.allocated_repairs')}</p>
                  <p className="font-display text-display text-amber-500">{selectedItemHistory.allocated_quantity}</p>
                </div>
                <div>
                  <p className="font-label-sm text-label-sm text-on-surface-variant uppercase mb-1">{t('inventory.available_sale')}</p>
                  <p className="font-display text-display text-emerald-500">{selectedItemHistory.stock_quantity - selectedItemHistory.allocated_quantity}</p>
                </div>
              </div>

              {/* History Timeline */}
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">{t('inventory.history_timeline')}</h3>
                {historyLoading ? (
                  <div className="flex justify-center p-6"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>
                ) : (!selectedItemHistory.history || selectedItemHistory.history.length === 0) ? (
                  <p className="text-on-surface-variant opacity-70 italic p-4 text-center font-body-md">{t('inventory.no_history')}</p>
                ) : (
                  <div className="space-y-4 border-l-2 border-outline-variant pl-6 ml-3 relative">
                    {selectedItemHistory.history.map((event: any, idx: number) => {
                      let title = '';
                      let details = '';
                      let dotColor = 'bg-surface-container';
                      
                      if (event.type === 'purchase') {
                        title = `Stock Purchased from ${event.supplier_name || 'Supplier'}`;
                        details = `Invoice #${event.purchase_number} • Added +${event.quantity} units @ ${event.price.toLocaleString()} DA (Cost)`;
                        dotColor = 'bg-emerald-500 ring-4 ring-emerald-500/20';
                      } else if (event.type === 'sale') {
                        title = `Sold to Client`;
                        details = `Invoice #${event.invoice_number} • Deducted -${event.quantity} units @ ${event.price.toLocaleString()} DA (Retail)`;
                        dotColor = 'bg-primary ring-4 ring-primary/20';
                      } else if (event.type === 'repair') {
                        title = `Allocated to Repair Ticket`;
                        details = `Ticket #${event.ticket_number} • Deducted -${event.quantity} units @ ${event.price.toLocaleString()} DA (Cost)`;
                        dotColor = 'bg-amber-500 ring-4 ring-amber-500/20';
                      }

                      return (
                        <div key={idx} className="relative bg-surface-container-lowest border border-outline-variant p-4 rounded-lg">
                          <div className={`absolute -left-[45px] top-4 w-3 h-3 rounded-full ${dotColor}`}></div>
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-body-md font-bold text-on-surface">{title}</h4>
                              <p className="font-body-sm text-on-surface-variant mt-1">{details}</p>
                            </div>
                            <span className="font-label-sm text-[10px] text-on-surface bg-surface-container px-2 py-0.5 rounded border border-outline-variant">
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
            <div className="p-4 border-t border-outline-variant bg-surface-container-lowest flex justify-end">
              <button onClick={() => setShowDetailsModal(false)} className="bg-surface-container hover:bg-surface-container-high text-on-surface px-4 py-2 rounded font-label-sm text-label-sm font-bold transition-colors">
                {t('inventory.close')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
