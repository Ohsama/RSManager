import React, { useState, useEffect, useRef } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Search, Plus, Minus, Printer, CheckCircle, CreditCard, Banknote } from 'lucide-react';
import clsx from 'clsx';

export default function POS() {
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
    if (!checkoutSuccess) return;
    try {
      await api.post(`/pos/receipt/${checkoutSuccess.id}/print`);
      alert('Sent to thermal printer!');
    } catch {
      // Thermal printer not connected — open PDF in browser instead
      await openPdfInline(`/pos/receipt/${checkoutSuccess.id}/pdf`);
    }
  };

  if (checkoutSuccess) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white p-8 rounded-2xl shadow-sm border border-emerald-100 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-emerald-600" />
        </div>
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Checkout Complete</h2>
        <p className="text-slate-500 mb-8">Invoice #{checkoutSuccess.invoice_number}</p>
        
        <div className="bg-slate-50 p-6 rounded-xl mb-8 text-left space-y-3">
          <div className="flex justify-between text-lg"><span className="text-slate-500">Total Amount:</span> <span className="font-bold">{checkoutSuccess.total_amount} DA</span></div>
          {checkoutSuccess.change_given > 0 && (
            <div className="flex justify-between text-lg text-emerald-600"><span className="font-medium">Change Due:</span> <span className="font-bold">{checkoutSuccess.change_given} DA</span></div>
          )}
        </div>

        <div className="flex space-x-4">
          <button onClick={printReceipt} className="flex-1 bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-xl font-medium flex items-center justify-center">
            <Printer className="w-5 h-5 mr-2" /> Print Receipt
          </button>
          <button onClick={() => setCheckoutSuccess(null)} className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 py-3 rounded-xl font-medium">
            New Sale
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] space-x-6">
      {/* Left Area - Products */}
      <div className="flex-1 flex flex-col space-y-4">
        <div className="flex space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              ref={searchInputRef}
              type="text" 
              placeholder="Scan barcode or search items..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl shadow-sm text-lg focus:ring-2 focus:ring-brand-500 outline-none"
              autoFocus
            />
            {items.length > 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-white shadow-xl border border-slate-100 rounded-xl overflow-hidden z-20 max-h-96 overflow-y-auto">
                {items.map(item => (
                  <button 
                    key={item.id} 
                    onClick={() => addToCart(item)}
                    disabled={(item.stock_quantity - item.allocated_quantity) <= 0}
                    className="w-full text-left p-4 border-b border-slate-100 hover:bg-slate-50 transition flex justify-between items-center disabled:opacity-50"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{item.item_name}</p>
                      <p className="text-sm text-slate-500">{item.barcode} • {item.stock_quantity - item.allocated_quantity} in stock</p>
                    </div>
                    <span className="font-bold text-brand-600">{item.retail_price} DA</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => setShowCustomModal(true)} className="px-6 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 font-medium text-slate-700 flex items-center">
            <Plus className="w-5 h-5 mr-2" /> Custom Item
          </button>
        </div>

        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col items-center justify-center text-slate-400">
          <Search className="w-16 h-16 mb-4 text-slate-200" />
          <p className="text-lg">Search for products or scan a barcode to add to cart.</p>
        </div>
      </div>

      {/* Right Area - Cart */}
      <div className="w-96 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <h2 className="font-bold text-slate-900">Current Cart</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 italic">Cart is empty</div>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start pb-4 border-b border-slate-100">
                <div className="flex-1 pr-4">
                  <p className="font-medium text-slate-900 line-clamp-2 leading-tight">{item.description}</p>
                  <p className="text-brand-600 font-bold mt-1">{item.unit_price} DA</p>
                </div>
                <div className="flex items-center space-x-2 bg-slate-100 rounded-lg p-1">
                  <button onClick={() => updateQty(idx, -1)} className="p-1 hover:bg-white rounded"><Minus className="w-4 h-4" /></button>
                  <span className="w-6 text-center font-medium">{item.quantity}</span>
                  <button onClick={() => updateQty(idx, 1)} className="p-1 hover:bg-white rounded"><Plus className="w-4 h-4" /></button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 rounded-b-xl space-y-4">
          <div className="flex flex-col space-y-1 pb-2 border-b border-slate-200">
            <label className="text-sm font-medium text-slate-700">Customer (Optional)</label>
            <select
              value={selectedCustomerId || ''}
              onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 outline-none text-slate-700"
            >
              <option value="">Walk-in Customer</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>
              ))}
            </select>
          </div>

          <div className="flex justify-between items-center text-slate-600">
            <span>Subtotal</span>
            <span className="font-medium">{subtotal} DA</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-slate-600 flex-1">Trade-In Discount (DA)</span>
            <input 
              type="number" 
              min="0"
              value={tradeInDiscount || ''} 
              onChange={e => setTradeInDiscount(Number(e.target.value))}
              className="w-24 px-2 py-1 border border-slate-300 rounded text-right"
              placeholder="0"
            />
          </div>

          <div className="border-t border-slate-200 pt-4 flex justify-between items-end">
            <span className="text-lg font-medium text-slate-900">Total</span>
            <span className="text-3xl font-bold text-brand-600">{total} DA</span>
          </div>

          <div className="pt-4 grid grid-cols-2 gap-2">
            <button 
              onClick={() => setPaymentMethod('cash')}
              className={clsx("py-3 rounded-lg font-medium flex justify-center items-center transition", paymentMethod === 'cash' ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300")}
            >
              <Banknote className="w-5 h-5 mr-2" /> Cash
            </button>
            <button 
              onClick={() => setPaymentMethod('card')}
              className={clsx("py-3 rounded-lg font-medium flex justify-center items-center transition", paymentMethod === 'card' ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300")}
            >
              <CreditCard className="w-5 h-5 mr-2" /> Card
            </button>
          </div>

          {paymentMethod === 'cash' && (
            <div className="pt-2">
              <input 
                type="number"
                placeholder="Cash Tendered"
                value={cashTendered}
                onChange={e => setCashTendered(Number(e.target.value))}
                className="w-full text-xl py-3 px-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none text-right"
              />
              {change > 0 && <div className="text-emerald-600 font-bold mt-2 text-right text-lg">Change: {change} DA</div>}
            </div>
          )}

          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || loading}
            className="w-full mt-4 bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-xl font-bold text-lg transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Complete Sale'}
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
