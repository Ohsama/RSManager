import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { Search, Plus, Minus, Printer, CheckCircle, CreditCard, Banknote } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function POS() {
  const { t } = useTranslation();
  const [cart, setCart] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [tradeInDiscount, setTradeInDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mixed'>('cash');
  const [cashTendered, setCashTendered] = useState<number | ''>('');
  
  // Custom item form
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customItem, setCustomItem] = useState({ type: 'software_service', desc: '', price: 0 });

  const [loading, setLoading] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState<any>(null);

  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Global listener so barcode scanner works even if search input loses focus
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ignore if currently typing in another input/textarea or if it's a modifier key
      if (
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        e.key.length === 1 &&
        !e.ctrlKey && !e.altKey && !e.metaKey
      ) {
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const { data } = await api.get('/customers');
        setCustomers(data);
      } catch (err) {
        console.error('Failed to load customers', err);
      }
    };
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (search.length > 2) {
      const timer = setTimeout(async () => {
        const { data } = await api.get(`/inventory/search?q=${search}`);
        setItems(data);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setItems([]);
    }
  }, [search]);

  const addToCart = (item: any) => {
    const existing = cart.find(c => c.inventory_item_id === item.id);
    if (existing) {
      if (existing.quantity >= item.stock_quantity - item.allocated_quantity) return;
      setCart(cart.map(c => c.inventory_item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { 
        inventory_item_id: item.id, 
        item_type: 'retail', 
        description: item.item_name, 
        unit_price: item.retail_price, 
        quantity: 1,
        max_stock: item.stock_quantity - item.allocated_quantity
      }]);
    }
    setSearch('');
    setItems([]);
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!search.trim()) return;
      
      try {
        // Check if it's a repair ticket barcode
        if (search.toUpperCase().startsWith('TKT-')) {
          const { data: ticket } = await api.get(`/repairs/barcode/${search.toUpperCase()}`);
          if (ticket) {
            if (ticket.current_status === 'collected') {
              alert('This ticket has already been collected and paid for.');
              setSearch('');
              return;
            }
            // Check if already in cart
            if (cart.find(c => c.repair_ticket_id === ticket.id)) {
              alert('Ticket is already in the cart.');
              setSearch('');
              return;
            }
            
            setCart([...cart, {
              repair_ticket_id: ticket.id,
              item_type: 'repair_fee',
              description: `Repair Service - ${ticket.device_brand} ${ticket.device_model} (TKT #${ticket.id})`,
              unit_price: ticket.actual_service_fee || ticket.estimated_cost || 0,
              quantity: 1,
              max_stock: 1
            }]);
            
            // Auto select customer if not set
            if (!selectedCustomerId && ticket.customer_id) {
              setSelectedCustomerId(ticket.customer_id.toString());
            }
            
            setSearch('');
            setItems([]);
            return;
          }
        }

        // Inventory barcode fallback
        const { data } = await api.get(`/inventory/search?q=${search}`);
        if (data && data.length > 0) {
          const exact = data.find((i: any) => i.barcode === search || i.imei_serial === search);
          const itemToAdd = exact || data[0];
          
          if (itemToAdd) {
            const availableStock = itemToAdd.stock_quantity - itemToAdd.allocated_quantity;
            if (availableStock <= 0) {
              alert(`${itemToAdd.item_name} is out of stock!`);
              return;
            }
            addToCart(itemToAdd);
          }
        } else {
          alert('No item found with that query or barcode.');
        }
      } catch (err) {
        console.error('Failed to search item by barcode scan', err);
        alert('Item or ticket not found');
      }
    }
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    setCart([...cart, {
      item_type: customItem.type,
      description: customItem.desc,
      unit_price: customItem.price,
      quantity: 1
    }]);
    setShowCustomModal(false);
    setCustomItem({ type: 'software_service', desc: '', price: 0 });
  };

  const updateQty = (index: number, delta: number) => {
    const newCart = [...cart];
    const item = newCart[index];
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      newCart.splice(index, 1);
    } else {
      if (item.inventory_item_id && newQty > item.max_stock) return;
      item.quantity = newQty;
    }
    setCart(newCart);
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
  const total = Math.max(0, subtotal - tradeInDiscount);
  const change = paymentMethod === 'cash' && Number(cashTendered) > total ? Number(cashTendered) - total : 0;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setLoading(true);
    try {
      const payload = {
        customer_id: selectedCustomerId,
        cart_items: cart.map(c => ({
          item_type: c.item_type,
          description: c.description,
          inventory_item_id: c.inventory_item_id ?? null,
          repair_ticket_id: c.repair_ticket_id ?? null,
          quantity: c.quantity,
          unit_price: c.unit_price,
          cost_price: c.cost_price ?? 0
        })),
        payment_method: paymentMethod,
        cash_tendered: paymentMethod === 'cash' ? Number(cashTendered) : null,
        notes: tradeInDiscount > 0 ? `Trade-in discount applied: ${tradeInDiscount} DA` : null
      };
      
      const { data } = await api.post('/pos/checkout', payload);
      setCheckoutSuccess(data);
      setCart([]);
      setTradeInDiscount(0);
      setCashTendered('');
      setSelectedCustomerId(null);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  const printReceipt = async () => {
    if (checkoutSuccess) {
      try {
        const pdfUrl = `http://localhost:8000/api/pos/receipt/${checkoutSuccess.id}/pdf`;
        // @ts-ignore
        if (window.pywebview && window.pywebview.api && window.pywebview.api.print_pdf_url) {
          // @ts-ignore
          await window.pywebview.api.print_pdf_url(pdfUrl);
        } else {
          window.open(pdfUrl, '_blank');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (checkoutSuccess) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-surface-container-lowest p-8 rounded-2xl shadow-sm border border-outline-variant text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-primary" />
        </div>
        <h2 className="font-display text-3xl font-bold text-on-surface mb-2">{t('pos.checkout_complete')}</h2>
        <p className="text-on-surface-variant mb-8 font-body-md">{t('pos.invoice')} #{checkoutSuccess.invoice_number}</p>
        
        <div className="bg-surface-container p-6 rounded-xl mb-8 text-left space-y-3 border border-outline-variant">
          <div className="flex justify-between text-lg">
            <span className="text-on-surface-variant font-body-md">{t('pos.total_amount')}</span>
            <span className="font-bold text-on-surface">{checkoutSuccess.total_amount} DA</span>
          </div>
          {checkoutSuccess.change_given > 0 && (
            <div className="flex justify-between text-lg text-primary">
              <span className="font-medium font-body-md">{t('pos.change_due')}</span>
              <span className="font-bold">{checkoutSuccess.change_given} DA</span>
            </div>
          )}
        </div>

        <div className="flex space-x-4">
          <button onClick={printReceipt} className="flex-1 bg-primary hover:bg-surface-tint text-on-primary py-3 rounded-xl font-bold flex items-center justify-center transition-colors">
            <Printer className="w-5 h-5 mr-2" /> {t('pos.print_receipt')}
          </button>
          <button onClick={() => setCheckoutSuccess(null)} className="flex-1 bg-surface-container hover:bg-surface-container-high text-on-surface py-3 rounded-xl font-bold border border-outline-variant transition-colors">
            {t('pos.new_sale')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden bg-background -mx-margin-desktop -mb-margin-desktop mt-[-32px]">
      {/* Left Area - Products */}
      <div className="flex-1 flex flex-col h-full border-r border-outline-variant bg-surface p-gutter overflow-hidden">
        <div className="flex space-x-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
            <input 
              ref={searchInputRef}
              type="text" 
              placeholder={t('pos.search_placeholder')} 
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full pl-12 pr-4 py-3 bg-surface-container border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body-md text-body-md text-on-surface placeholder-on-surface-variant transition-colors"
              autoFocus
            />
            {items.length > 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-surface-container-highest shadow-xl border border-outline-variant rounded-xl overflow-hidden z-20 max-h-96 overflow-y-auto">
                {items.map(item => (
                  <button 
                    key={item.id} 
                    onClick={() => addToCart(item)}
                    disabled={(item.stock_quantity - item.allocated_quantity) <= 0}
                    className="w-full text-left p-4 border-b border-outline-variant/50 hover:bg-surface-container-high transition flex justify-between items-center disabled:opacity-50"
                  >
                    <div>
                      <p className="font-body-md font-semibold text-on-surface">{item.item_name}</p>
                      <p className="font-label-sm text-on-surface-variant">{item.barcode} • {item.stock_quantity - item.allocated_quantity} in stock</p>
                    </div>
                    <span className="font-body-lg font-bold text-primary">{item.retail_price} DA</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => setShowCustomModal(true)} className="px-6 bg-surface-container border border-outline-variant rounded font-body-md text-body-md text-on-surface hover:bg-surface-container-high flex items-center transition-colors">
            <Plus className="w-5 h-5 mr-2" /> {t('pos.custom_item')}
          </button>
        </div>

        <div className="flex-1 bg-surface-container-lowest rounded border border-outline-variant p-6 flex flex-col items-center justify-center text-on-surface-variant opacity-50">
          <Search className="w-16 h-16 mb-4" />
          <p className="font-body-md">{t('pos.search_empty')}</p>
        </div>
      </div>

      {/* Right Area - Cart */}
      <div className="w-[380px] bg-surface-container-lowest flex flex-col h-full z-10">
        <div className="p-4 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
          <h2 className="font-headline-sm text-on-surface font-bold">{t('pos.current_cart')}</h2>
          <span className="bg-primary text-on-primary font-label-sm px-2 py-0.5 rounded-full">{cart.length}</span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-on-surface-variant opacity-50">
              <span className="material-symbols-outlined text-4xl mb-2">shopping_cart</span>
              <p className="font-body-md">{t('pos.cart_empty')}</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start pb-4 border-b border-outline-variant/30">
                <div className="flex-1 pr-4">
                  <p className="font-body-md font-semibold text-on-surface line-clamp-2 leading-tight">{item.description}</p>
                  <p className="font-label-sm font-bold text-primary mt-1">{item.unit_price} DA</p>
                </div>
                <div className="flex items-center space-x-2 bg-surface-container rounded p-1 border border-outline-variant">
                  <button onClick={() => updateQty(idx, -1)} className="p-1 hover:bg-surface-container-high rounded text-on-surface transition-colors"><Minus className="w-3 h-3" /></button>
                  <span className="w-6 text-center font-label-sm font-bold text-on-surface">{item.quantity}</span>
                  <button onClick={() => updateQty(idx, 1)} className="p-1 hover:bg-surface-container-high rounded text-on-surface transition-colors"><Plus className="w-3 h-3" /></button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-surface-container-low border-t border-outline-variant space-y-4">
          <div className="flex flex-col space-y-1 pb-3 border-b border-outline-variant/30">
            <label className="font-label-sm text-on-surface-variant font-bold">{t('pos.customer_optional')}</label>
            <select
              value={selectedCustomerId || ''}
              onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-sm text-on-surface transition-colors"
            >
              <option value="">{t('pos.walk_in')}</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>
              ))}
            </select>
          </div>

          <div className="flex justify-between items-center text-on-surface-variant font-body-sm">
            <span>{t('pos.subtotal')}</span>
            <span className="font-semibold text-on-surface">{subtotal} DA</span>
          </div>
          
          <div className="flex items-center justify-between text-on-surface-variant font-body-sm">
            <span>{t('pos.trade_in')}</span>
            <div className="flex items-center">
              <input 
                type="number" 
                min="0"
                value={tradeInDiscount || ''} 
                onChange={e => setTradeInDiscount(Number(e.target.value))}
                className="w-20 px-2 py-1 bg-surface-container border border-outline-variant rounded text-right font-body-sm focus:border-primary outline-none text-on-surface"
                placeholder="0"
              />
              <span className="ml-1">DA</span>
            </div>
          </div>

          <div className="border-t border-outline-variant pt-3 flex justify-between items-end">
            <span className="font-body-lg font-bold text-on-surface">{t('pos.total')}</span>
            <span className="font-display text-2xl font-black text-primary">{total} DA</span>
          </div>

          <div className="pt-2 grid grid-cols-2 gap-2">
            <button 
              onClick={() => setPaymentMethod('cash')}
              className={clsx("py-2.5 rounded font-label-sm font-bold flex justify-center items-center transition-colors border", paymentMethod === 'cash' ? "bg-primary text-on-primary border-primary" : "bg-surface-container text-on-surface border-outline-variant hover:bg-surface-container-high")}
            >
              <Banknote className="w-4 h-4 mr-2" /> {t('pos.cash')}
            </button>
            <button 
              onClick={() => setPaymentMethod('card')}
              className={clsx("py-2.5 rounded font-label-sm font-bold flex justify-center items-center transition-colors border", paymentMethod === 'card' ? "bg-primary text-on-primary border-primary" : "bg-surface-container text-on-surface border-outline-variant hover:bg-surface-container-high")}
            >
              <CreditCard className="w-4 h-4 mr-2" /> {t('pos.card')}
            </button>
          </div>

          {paymentMethod === 'cash' && (
            <div className="pt-1">
              <input 
                type="number"
                placeholder={t('pos.cash_tendered')}
                value={cashTendered}
                onChange={e => setCashTendered(Number(e.target.value))}
                className="w-full text-lg font-bold py-2 px-3 bg-surface-container-lowest border border-outline-variant rounded focus:ring-1 focus:ring-primary focus:border-primary outline-none text-right text-on-surface"
              />
              {change > 0 && <div className="text-emerald-500 font-bold mt-1 text-right font-label-sm">{t('pos.change')}: {change} DA</div>}
            </div>
          )}

          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || loading}
            className="w-full mt-2 bg-primary hover:bg-surface-tint text-on-primary py-3.5 rounded font-bold transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? t('pos.processing') : t('pos.complete_sale')}
            {!loading && <CheckCircle className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {showCustomModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-900">Add Custom Service/Fee</h2>
              <button onClick={() => setShowCustomModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={addCustomItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                <select value={customItem.type} onChange={e => setCustomItem({...customItem, type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="software_service">Software Service</option>
                  <option value="repair_fee">Repair Fee (Without Ticket)</option>
                  <option value="retail">Miscellaneous Retail</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <input required autoFocus value={customItem.desc} onChange={e => setCustomItem({...customItem, desc: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. OS Reinstall" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Price (DA)</label>
                <input type="number" required min="0" value={customItem.price || ''} onChange={e => setCustomItem({...customItem, price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" placeholder="0" />
              </div>
              <button type="submit" className="w-full mt-2 bg-brand-600 hover:bg-brand-700 text-white py-2 rounded-lg font-medium">Add to Cart</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
