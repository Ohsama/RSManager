import React, { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Search, Truck, Printer, Package, ChevronRight, Check, Trash2, ArrowLeft, Calendar, FileText, PlusCircle, Wrench, Smartphone } from 'lucide-react';
import clsx from 'clsx';
import InventoryItemForm from '../components/InventoryItemForm';
import { useTranslation } from 'react-i18next';

export default function Purchases() {
  const { t } = useTranslation();
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Wizard State
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Supplier
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');

  // Step 2: Items
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [searchItemQuery, setSearchItemQuery] = useState('');
  const [cart, setCart] = useState<{ inventory_item_id: number; item_name: string; quantity: number; cost_price: number }[]>([]);
  const [showItemForm, setShowItemForm] = useState(false);
  const [openSection, setOpenSection] = useState<'spare_part' | 'retail' | 'phone' | null>('spare_part');
  const [openBrandId, setOpenBrandId] = useState<string | null>(null);


  // Step 3: Review
  const [notes, setNotes] = useState('');

  const fetchPurchases = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/purchases');
      setPurchases(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliersAndInventory = async () => {
    setSuppliersLoading(true);
    try {
      const [suppRes, invRes] = await Promise.all([
        api.get('/suppliers'),
        api.get('/inventory?include_inactive=true'),
      ]);
      setSuppliers(suppRes.data || []);
      // Handle both paginated and array responses
      const inv = invRes.data;
      setInventoryItems(Array.isArray(inv) ? inv : (inv.items || []));
    } catch (err) {
      console.error('Error fetching suppliers/inventory:', err);
    } finally {
      setSuppliersLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
    fetchSuppliersAndInventory();
  }, []);

  const openWizard = () => {
    setStep(1);
    setSelectedSupplierId('');
    setCart([]);
    setNotes('');
    setSearchItemQuery('');
    setIsWizardOpen(true);
    // Re-fetch suppliers every time wizard opens
    fetchSuppliersAndInventory();
  };

  const closeWizard = () => setIsWizardOpen(false);

  const addToCart = (item: any) => {
    const existing = cart.find(c => c.inventory_item_id === item.id);
    if (existing) {
      setCart(cart.map(c => c.inventory_item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, {
        inventory_item_id: item.id,
        item_name: item.item_name,
        quantity: 1,
        cost_price: item.cost_price || 0
      }]);
    }
    setSearchItemQuery('');
  };

  const updateCartItem = (index: number, field: string, value: number) => {
    const newCart = [...cart];
    newCart[index] = { ...newCart[index], [field]: value };
    setCart(newCart);
  };

  const removeCartItem = (index: number) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const handleSubmit = async () => {
    try {
      await api.post('/purchases', {
        supplier_id: parseInt(selectedSupplierId),
        notes,
        items: cart
      });
      closeWizard();
      fetchPurchases();
    } catch (err: any) {
      alert(err.response?.data?.detail || t('purchases.alert_failed'));
    }
  };

  const handlePrintPurchase = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await openPdfInline(`/purchases/${id}/pdf`);
  };

  const filteredInventory = inventoryItems
    .filter(i =>
      i.item_name.toLowerCase().includes(searchItemQuery.toLowerCase()) ||
      (i.barcode && i.barcode.includes(searchItemQuery))
    )
    .slice(0, 8);

  const spareParts = inventoryItems.filter(i => i.item_type === 'spare_part');
  const retailItems = inventoryItems.filter(i => i.item_type === 'retail');
  const phoneItems = inventoryItems.filter(i => i.item_type === 'phone');

  const totalCost = cart.reduce((sum, item) => sum + (item.quantity * item.cost_price), 0);

  // ─── Wizard View ─────────────────────────────────────────────────────────────
  if (isWizardOpen) {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant overflow-hidden flex flex-col" style={{ minHeight: '70vh' }}>

          {/* Header */}
          <div className="px-8 py-5 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
            <div className="flex items-center gap-4">
              <button onClick={closeWizard} className="p-2 hover:bg-surface-container rounded-lg text-on-surface-variant transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-headline-md text-on-surface font-bold">{t('purchases.new_purchase')}</h2>
            </div>

            {/* Steps Indicator */}
            <div className="flex items-center gap-2">
              {[1, 2, 3].map(s => (
                <div key={s} className="flex items-center">
                  <div className={clsx(
                    "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all",
                    step === s ? "bg-primary text-on-primary border-primary" :
                      step > s ? "bg-secondary-container text-primary border-secondary-container" :
                        "bg-surface-container text-on-surface-variant border-outline-variant"
                  )}>
                    {step > s ? <Check className="w-4 h-4" /> : s}
                  </div>
                  {s < 3 && <div className={clsx("w-8 h-1 mx-2 rounded transition-all", step > s ? "bg-primary" : "bg-outline-variant")} />}
                </div>
              ))}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">

            {/* Step 1: Select Supplier */}
            {step === 1 && (
              <div className="max-w-xl mx-auto space-y-6">
                <div className="text-center mb-8">
                  <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <Truck className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="font-headline-md text-on-surface font-bold mb-1">{t('purchases.step_supplier')}</h3>
                  <p className="text-on-surface-variant font-body-sm">{t('purchases.step_supplier_desc')}</p>
                </div>

                {suppliersLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {suppliers.map(sup => (
                      <button
                        key={sup.id}
                        onClick={() => setSelectedSupplierId(sup.id.toString())}
                        className={clsx(
                          "p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between",
                          selectedSupplierId === sup.id.toString()
                            ? "border-primary bg-primary/5"
                            : "border-outline-variant hover:border-primary/40 hover:bg-surface-container-low"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={clsx(
                            "w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm",
                            selectedSupplierId === sup.id.toString() ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"
                          )}>
                            {sup.name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <div>
                            <div className="font-body-lg font-bold text-on-surface">{sup.name}</div>
                            <div className="font-label-sm text-on-surface-variant text-[11px]">{sup.contact_name}{sup.phone ? ` • ${sup.phone}` : ''}</div>
                          </div>
                        </div>
                        {selectedSupplierId === sup.id.toString() && <Check className="w-5 h-5 text-primary" />}
                      </button>
                    ))}
                    {suppliers.length === 0 && (
                      <div className="text-center p-8 bg-surface-container rounded-xl border border-outline-variant">
                        <Truck className="w-10 h-10 text-on-surface-variant opacity-30 mx-auto mb-3" />
                        <p className="font-body-md text-on-surface-variant font-medium">{t('purchases.no_suppliers_found')}</p>
                        <p className="text-sm text-on-surface-variant opacity-70 mt-1">
                          {t('purchases.no_suppliers_hint')}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Add Items */}
            {step === 2 && (
              <div className="flex gap-8 h-full min-h-[400px]">
                {/* Search & Add */}
                <div className="w-1/2 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-headline-sm font-bold text-on-surface">{t('purchases.step_items')}</h3>
                    <button onClick={() => setShowItemForm(true)} className="flex items-center gap-1.5 text-primary hover:text-primary/80 font-label-sm font-bold bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg transition-colors">
                      <PlusCircle className="w-4 h-4" /> {t('purchases.quick_create')}
                    </button>
                  </div>
                  <div className="relative mb-4">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                    <input
                      type="text"
                      placeholder={t('purchases.search_items')}
                      className="w-full pl-10 pr-4 py-2.5 bg-surface-container border border-outline-variant rounded-xl font-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                      value={searchItemQuery}
                      onChange={e => setSearchItemQuery(e.target.value)}
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
                    {searchItemQuery ? (
                      filteredInventory.length > 0 ? filteredInventory.map(item => (
                        <button
                          key={item.id}
                          onClick={() => addToCart(item)}
                          className="w-full p-3 rounded-xl border border-outline-variant hover:border-primary/50 hover:bg-surface-container-low text-left transition-all flex justify-between items-center group"
                        >
                          <div>
                            <div className="font-body-md font-bold text-on-surface">{item.item_name}</div>
                            <div className="font-label-sm text-on-surface-variant text-[11px] mt-0.5">
                              {t('purchases.stock')}: {item.stock_quantity} • {t('purchases.cost')}: {item.cost_price} DA
                              {item.barcode && ` • ${item.barcode}`}
                            </div>
                          </div>
                          <div className="w-7 h-7 rounded-full bg-primary/10 group-hover:bg-primary flex items-center justify-center transition-colors">
                            <Plus className="w-4 h-4 text-primary group-hover:text-on-primary" />
                          </div>
                        </button>
                      )) : (
                        <div className="text-center text-sm text-on-surface-variant mt-6 opacity-70">
                          {t('purchases.no_items_found')} "{searchItemQuery}"
                        </div>
                      )
                    ) : (
                      <>
                        {/* ── Spare Parts Section ── */}
                        <div className="rounded-xl border border-outline-variant overflow-hidden">
                          <button onClick={() => setOpenSection(openSection === 'spare_part' ? null : 'spare_part')}
                            className={`w-full flex items-center justify-between px-4 py-3 font-body-md font-bold transition-colors ${openSection === 'spare_part' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}>
                            <div className="flex items-center gap-2">
                              <Wrench className="w-4 h-4" /> {t('purchases.spare_parts')}
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${openSection === 'spare_part' ? 'bg-on-primary/20 text-on-primary' : 'bg-outline-variant/50 text-on-surface-variant'}`}>{spareParts.length}</span>
                            </div>
                            <ChevronRight className={`w-4 h-4 transition-transform ${openSection === 'spare_part' ? 'rotate-90' : ''}`} />
                          </button>
                          {openSection === 'spare_part' && (
                            <div className="divide-y divide-outline-variant/50 max-h-64 overflow-y-auto custom-scrollbar">
                              {spareParts.length === 0 ? (
                                <div className="p-4 text-center text-sm text-on-surface-variant opacity-60">{t('purchases.no_spare_parts')}</div>
                              ) : spareParts.map(item => (
                                <button key={item.id} onClick={() => addToCart(item)} className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-surface-container-low transition-colors group">
                                  <div>
                                    <div className="font-body-md font-bold text-on-surface text-sm">{item.item_name}</div>
                                    <div className="text-[11px] text-on-surface-variant">{t('purchases.stock')}: {item.stock_quantity} • {item.cost_price} DA</div>
                                  </div>
                                  <Plus className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* ── Retail Section ── */}
                        <div className="rounded-xl border border-outline-variant overflow-hidden">
                          <button onClick={() => setOpenSection(openSection === 'retail' ? null : 'retail')}
                            className={`w-full flex items-center justify-between px-4 py-3 font-body-md font-bold transition-colors ${openSection === 'retail' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}>
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4" /> {t('purchases.retail')}
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${openSection === 'retail' ? 'bg-on-primary/20 text-on-primary' : 'bg-outline-variant/50 text-on-surface-variant'}`}>{retailItems.length}</span>
                            </div>
                            <ChevronRight className={`w-4 h-4 transition-transform ${openSection === 'retail' ? 'rotate-90' : ''}`} />
                          </button>
                          {openSection === 'retail' && (
                            <div className="divide-y divide-outline-variant/50 max-h-64 overflow-y-auto custom-scrollbar">
                              {retailItems.length === 0 ? (
                                <div className="p-4 text-center text-sm text-on-surface-variant opacity-60">{t('purchases.no_retail')}</div>
                              ) : retailItems.map(item => (
                                <button key={item.id} onClick={() => addToCart(item)} className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-surface-container-low transition-colors group">
                                  <div>
                                    <div className="font-body-md font-bold text-on-surface text-sm">{item.item_name}</div>
                                    <div className="text-[11px] text-on-surface-variant">{t('purchases.stock')}: {item.stock_quantity} • {item.cost_price} DA</div>
                                  </div>
                                  <Plus className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* ── Phones Section ── */}
                        <div className="rounded-xl border border-outline-variant overflow-hidden">
                          <button onClick={() => setOpenSection(openSection === 'phone' ? null : 'phone')}
                            className={`w-full flex items-center justify-between px-4 py-3 font-body-md font-bold transition-colors ${openSection === 'phone' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}>
                            <div className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4" /> {t('purchases.phones')}
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${openSection === 'phone' ? 'bg-on-primary/20 text-on-primary' : 'bg-outline-variant/50 text-on-surface-variant'}`}>{phoneItems.length}</span>
                            </div>
                            <ChevronRight className={`w-4 h-4 transition-transform ${openSection === 'phone' ? 'rotate-90' : ''}`} />
                          </button>
                          {openSection === 'phone' && (
                            <div className="max-h-[350px] overflow-y-auto custom-scrollbar">
                              {phoneItems.length === 0 ? (
                                <div className="p-4 text-center text-sm text-on-surface-variant opacity-60">{t('purchases.no_phones')}</div>
                              ) : (
                                <>
                                  {Array.from(new Set(phoneItems.map(i => i.brand || 'Other'))).map(brand => (
                                    <div key={brand}>
                                      <button onClick={() => setOpenBrandId(openBrandId === brand ? null : brand)}
                                        className="w-full flex items-center justify-between px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-left text-sm font-bold text-on-surface transition-colors border-b border-outline-variant/40">
                                        <span>{brand}</span>
                                        <ChevronRight className={`w-4 h-4 transition-transform ${openBrandId === brand ? 'rotate-90' : ''}`} />
                                      </button>
                                      {openBrandId === brand && (
                                        <div className="divide-y divide-outline-variant/30">
                                          {phoneItems.filter(i => (i.brand || 'Other') === brand).map(item => (
                                            <button key={item.id} onClick={() => addToCart(item)} className="w-full flex items-center justify-between pl-6 pr-4 py-3 text-left hover:bg-surface-container-low transition-colors group">
                                              <div>
                                                <div className="text-sm font-bold text-on-surface">{item.item_name}</div>
                                                <div className="text-[11px] text-on-surface-variant mt-0.5">{t('purchases.stock')}: {item.stock_quantity} • {item.cost_price} DA{item.imei_serial ? ` • IMEI: ${item.imei_serial}` : ''}</div>
                                              </div>
                                              <Plus className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors flex-shrink-0 ml-4" />
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Cart */}
                <div className="w-1/2 flex flex-col border-l border-outline-variant pl-8">
                  <h3 className="font-headline-sm font-bold text-on-surface mb-4">
                    {t('purchases.order_items')}
                    {cart.length > 0 && <span className="ml-2 bg-primary text-on-primary text-xs px-2 py-0.5 rounded-full">{cart.length}</span>}
                  </h3>
                  {cart.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-outline-variant rounded-xl text-on-surface-variant opacity-50">
                      <Package className="w-10 h-10 mb-2" />
                      <p className="font-body-sm">{t('purchases.no_items_added')}</p>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1">
                      {cart.map((item, idx) => (
                        <div key={idx} className="p-3 bg-surface-container rounded-xl border border-outline-variant">
                          <div className="flex justify-between items-start mb-3">
                            <span className="font-body-md font-bold text-on-surface line-clamp-1">{item.item_name}</span>
                            <button onClick={() => removeCartItem(idx)} className="text-on-surface-variant hover:text-error transition-colors ml-2">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex gap-3">
                            <div className="flex-1">
                              <label className="block text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">{t('purchases.qty')}</label>
                              <input
                                type="number" min="1" value={item.quantity}
                                onChange={e => updateCartItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                                className="w-full px-2 py-1.5 bg-surface border border-outline-variant rounded-lg font-body-md text-on-surface focus:border-primary outline-none transition-all text-center"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="block text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">{t('purchases.cost')} (DA)</label>
                              <input
                                type="number" min="0" value={item.cost_price}
                                onChange={e => updateCartItem(idx, 'cost_price', parseFloat(e.target.value) || 0)}
                                className="w-full px-2 py-1.5 bg-surface border border-outline-variant rounded-lg font-body-md text-on-surface focus:border-primary outline-none transition-all text-right"
                              />
                            </div>
                            <div className="w-20 flex flex-col">
                              <span className="block text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">{t('purchases.total')}</span>
                              <span className="py-1.5 font-bold text-primary text-sm text-right">{(item.quantity * item.cost_price).toFixed(0)} DA</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {cart.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-outline-variant flex justify-between items-center">
                      <span className="font-label-sm text-on-surface-variant font-bold uppercase tracking-wider">{t('purchases.order_total')}</span>
                      <span className="font-headline-md font-black text-primary">{totalCost.toFixed(0)} DA</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Review & Confirm */}
            {step === 3 && (
              <div className="max-w-2xl mx-auto space-y-6">
                <div className="text-center mb-8">
                  <div className="w-14 h-14 rounded-full bg-secondary-container flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="font-headline-md text-on-surface font-bold mb-1">{t('purchases.step_review')}</h3>
                  <p className="text-on-surface-variant font-body-sm">{t('purchases.step_review_desc')}</p>
                </div>

                <div className="bg-surface-container rounded-2xl p-6 border border-outline-variant space-y-6">
                  <div className="flex justify-between items-center pb-4 border-b border-outline-variant/50">
                    <div>
                      <p className="font-label-sm text-on-surface-variant text-[10px] uppercase tracking-wider mb-1">{t('purchases.supplier')}</p>
                      <p className="font-headline-sm font-bold text-on-surface">{suppliers.find(s => s.id.toString() === selectedSupplierId)?.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-label-sm text-on-surface-variant text-[10px] uppercase tracking-wider mb-1">{t('purchases.total_cost')}</p>
                      <p className="font-display font-black text-primary">{totalCost.toFixed(0)} DA</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="font-label-sm text-on-surface-variant text-[10px] uppercase tracking-wider">{t('purchases.items')} ({cart.length})</p>
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center font-body-sm text-on-surface bg-surface-container-low p-3 rounded-lg border border-outline-variant/50">
                        <span className="flex items-center gap-2">
                          <span className="bg-primary text-on-primary text-xs font-black px-2 py-0.5 rounded-full">{item.quantity}×</span>
                          {item.item_name}
                        </span>
                        <span className="font-bold text-on-surface">{(item.quantity * item.cost_price).toFixed(0)} DA</span>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block font-label-sm text-on-surface-variant text-[10px] uppercase tracking-wider mb-2">{t('purchases.order_notes')}</label>
                    <textarea
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="w-full p-3 bg-surface border border-outline-variant rounded-xl font-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
                      rows={3}
                      placeholder={t('purchases.order_notes_placeholder')}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-8 py-4 border-t border-outline-variant bg-surface-container-low flex justify-between items-center">
            <button
              onClick={() => step > 1 ? setStep((s) => (s - 1) as any) : closeWizard()}
              className="px-6 py-2.5 rounded-xl font-bold text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              {step === 1 ? t('purchases.cancel') : t('purchases.back')}
            </button>

            {step < 3 ? (
              <button
                onClick={() => setStep((s) => (s + 1) as any)}
                disabled={(step === 1 && !selectedSupplierId) || (step === 2 && cart.length === 0)}
                className="px-6 py-2.5 rounded-xl font-bold bg-primary text-on-primary hover:bg-surface-tint disabled:opacity-40 disabled:cursor-not-allowed flex items-center transition-colors"
              >
                {t('purchases.next')} <ChevronRight className="w-5 h-5 ml-1" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="px-8 py-2.5 rounded-xl font-bold bg-primary text-on-primary hover:bg-surface-tint flex items-center transition-colors shadow-sm"
              >
                {t('purchases.confirm_order')} <Check className="w-5 h-5 ml-2" />
              </button>
            )}
          </div>
        </div>
        {showItemForm && (
          <InventoryItemForm
            onSuccess={(newItem) => {
              setShowItemForm(false);
              fetchSuppliersAndInventory().then(() => {
                addToCart(newItem);
              });
            }}
            onCancel={() => setShowItemForm(false)}
          />
        )}
      </div>
    );
  }

  // ─── List View ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-display text-display text-primary font-black tracking-tight">{t('purchases.title')}</h1>
          <p className="text-on-surface-variant font-body-md mt-1">{t('purchases.subtitle')}</p>
        </div>
        <button
          onClick={openWizard}
          className="bg-primary hover:bg-surface-tint text-on-primary px-5 py-2.5 rounded-xl flex items-center shadow-sm font-label-sm font-bold transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" /> {t('purchases.new_purchase')}
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : purchases.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
              <Package className="w-16 h-16 opacity-20 mb-4" />
              <p className="font-headline-sm font-medium text-on-surface-variant">{t('purchases.no_purchases')}</p>
              <p className="font-body-sm mt-1 opacity-70">{t('purchases.no_purchases_desc')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {purchases.map(order => (
                <div key={order.id} className="border border-outline-variant rounded-xl p-5 hover:shadow-md transition-all flex flex-col bg-surface-container/30 relative group">
                  <button
                    onClick={(e) => handlePrintPurchase(e, order.id)}
                    className="absolute top-4 right-4 p-1.5 text-on-surface-variant hover:text-primary rounded-lg bg-surface-container border border-outline-variant hover:shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                    title="Print PDF"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <div className="flex justify-between items-start mb-4 pr-8">
                    <div>
                      <span className="font-label-sm text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">#{order.purchase_number}</span>
                      <h4 className="font-headline-sm font-bold text-on-surface mt-0.5">{order.supplier_name}</h4>
                      <p className="font-label-sm text-[11px] text-on-surface-variant flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(order.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <span className="bg-secondary-container text-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-primary/20 shrink-0">
                      {t('purchases.received')}
                    </span>
                  </div>

                  <div className="border-t border-outline-variant/50 pt-4 flex-1">
                    <p className="font-label-sm text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                      {t('purchases.items')} ({order.items?.length || 0})
                    </p>
                    <div className="space-y-1.5 max-h-[100px] overflow-y-auto custom-scrollbar pr-1">
                      {(order.items || []).map((item: any) => (
                        <div key={item.id} className="flex justify-between items-center text-[12px] py-1 border-b border-outline-variant/30 last:border-0">
                          <div className="flex items-center gap-2">
                            <span className="bg-surface-container text-on-surface-variant font-bold px-1.5 py-0.5 rounded text-[10px]">{item.quantity}×</span>
                            <span className="font-medium text-on-surface truncate" title={item.item_name || item.inventory_item_name}>
                              {item.item_name || item.inventory_item_name}
                            </span>
                          </div>
                          <span className="font-bold text-on-surface shrink-0 ml-2">{item.cost_price} DA</span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <p className="font-label-sm text-[11px] text-on-surface-variant mt-3 bg-surface-container p-2.5 rounded-lg border border-outline-variant/50 italic line-clamp-2">
                        "{order.notes}"
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-outline-variant/50 flex justify-between items-center">
                    <span className="font-label-sm text-on-surface-variant text-[10px] uppercase tracking-wider">{t('purchases.total')}</span>
                    <span className="font-headline-sm font-black text-primary">
                      {(order.items || []).reduce((s: number, i: any) => s + (i.quantity * i.cost_price), 0).toFixed(0)} DA
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
