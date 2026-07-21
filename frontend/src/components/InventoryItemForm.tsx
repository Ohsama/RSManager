import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { Sparkles } from 'lucide-react';

interface InventoryItemFormProps {
  editingId?: number | null;
  initialData?: any;
  onSuccess: (item: any) => void;
  onCancel: () => void;
}

export default function InventoryItemForm({ editingId, initialData, onSuccess, onCancel }: InventoryItemFormProps) {
  const [deviceBrands, setDeviceBrands] = useState<any[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);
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

  // Smart Parser State
  const [missingModels, setMissingModels] = useState<{ brandName: string; brandId?: number; modelName: string }[]>([]);
  const [isCreatingModel, setIsCreatingModel] = useState(false);

  const IGNORE_PREFIXES = ['lcd', 'afficheur', 'ecran', 'batterie', 'battery', 'nappe', 'tactile', 'touch', 'glass', 'vitre', 'connecteur', 'charge'];
  
  const BRAND_ALIASES: Record<string, string> = {
    'sam': 'Samsung', 'samsung': 'Samsung',
    'iph': 'Apple', 'iphone': 'Apple', 'apple': 'Apple',
    'hw': 'Huawei', 'huawei': 'Huawei',
    'mi': 'Xiaomi', 'xiaomi': 'Xiaomi', 'redmi': 'Xiaomi',
    'oppo': 'Oppo', 'vivo': 'Vivo', 'realme': 'Realme', 'poco': 'Poco',
    'inf': 'Infinix', 'infinix': 'Infinix', 'tec': 'Tecno', 'tecno': 'Tecno',
    'itel': 'Itel', 'moto': 'Motorola', 'motorola': 'Motorola',
    'nok': 'Nokia', 'nokia': 'Nokia',
  };

  const parseSmartTitle = useCallback((title: string) => {
    if (!deviceBrands || deviceBrands.length === 0) return;
    
    const tokens = title.toLowerCase().split(/[\s,/-]+/).filter(t => t.length > 0);
    
    let currentBrand: any = null;
    let currentBrandName: string | null = null;
    
    const newCompatibleIds = new Set(formData.compatibility_device_ids);
    const newMissing: { brandName: string; brandId?: number; modelName: string }[] = [];
    
    for (const token of tokens) {
      if (IGNORE_PREFIXES.includes(token)) continue;
      
      const possibleBrandName = BRAND_ALIASES[token] || token.charAt(0).toUpperCase() + token.slice(1);
      const brandObj = deviceBrands.find(b => b.name.toLowerCase() === possibleBrandName.toLowerCase() || b.name.toLowerCase() === token);
      
      if (brandObj || BRAND_ALIASES[token]) {
        currentBrand = brandObj;
        currentBrandName = brandObj ? brandObj.name : possibleBrandName;
        continue;
      }
      
      if (currentBrandName) {
        const modelStr = token.toUpperCase();
        
        if (currentBrand) {
          const foundModel = currentBrand.models?.find((m: any) => m.name.toLowerCase() === modelStr.toLowerCase());
          if (foundModel) {
            newCompatibleIds.add(foundModel.id);
          } else {
            if (!newMissing.some(m => m.brandName === currentBrandName && m.modelName === modelStr)) {
              newMissing.push({ brandName: currentBrandName, brandId: currentBrand.id, modelName: modelStr });
            }
          }
        } else {
          if (!newMissing.some(m => m.brandName === currentBrandName && m.modelName === modelStr)) {
            newMissing.push({ brandName: currentBrandName, modelName: modelStr });
          }
        }
      }
    }
    
    const updatedIds = Array.from(newCompatibleIds);
    if (updatedIds.length !== formData.compatibility_device_ids.length || 
        !updatedIds.every(id => formData.compatibility_device_ids.includes(id))) {
      setFormData(prev => ({ ...prev, compatibility_device_ids: updatedIds }));
    }
    setMissingModels(newMissing);
  }, [deviceBrands, formData.compatibility_device_ids]);

  useEffect(() => {
    if (!formData.item_name) {
      setMissingModels([]);
      return;
    }
    const timer = setTimeout(() => {
      parseSmartTitle(formData.item_name);
    }, 800);
    return () => clearTimeout(timer);
  }, [formData.item_name, parseSmartTitle]);

  const handleQuickCreate = async (missing: { brandName: string; brandId?: number; modelName: string }) => {
    setIsCreatingModel(true);
    try {
      let brandId = missing.brandId;
      if (!brandId) {
        const brandRes = await api.post('/devices/brands', { name: missing.brandName });
        brandId = brandRes.data.id;
        setDeviceBrands(prev => [...prev, brandRes.data]);
      }
      
      const modelRes = await api.post(`/devices/brands/${brandId}/models`, {
        name: missing.modelName,
      });
      const newModel = modelRes.data;
      
      const brandsRes = await api.get('/devices/brands');
      setDeviceBrands(brandsRes.data);
      
      setFormData(prev => ({
        ...prev,
        compatibility_device_ids: [...prev.compatibility_device_ids, newModel.id]
      }));
      setMissingModels(prev => prev.filter(m => !(m.brandName === missing.brandName && m.modelName === missing.modelName)));
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to quick create');
    } finally {
      setIsCreatingModel(false);
    }
  };

  useEffect(() => {
    if (initialData) {
      setFormData({
        item_type: initialData.item_type || 'retail',
        item_name: initialData.item_name || '',
        brand: initialData.brand || '',
        barcode: initialData.barcode || '',
        imei_serial: initialData.imei_serial || '',
        cost_price: initialData.cost_price || 0,
        retail_price: initialData.retail_price || 0,
        stock_quantity: initialData.stock_quantity || 0,
        low_stock_threshold: initialData.low_stock_threshold || 5,
        compatibility_device_ids: initialData.compatibility_device_ids || []
      });
    }
  }, [initialData]);

  useEffect(() => {
    api.get('/devices/brands').then(res => setDeviceBrands(res.data)).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await api.put(`/inventory/${editingId}`, formData);
      } else {
        res = await api.post('/inventory', formData);
      }
      onSuccess(res.data);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to save item');
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant overflow-hidden flex flex-col" style={{ minHeight: '70vh' }}>
      <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
        <h2 className="font-headline-md text-headline-md text-on-surface">{editingId ? 'Edit Item' : 'Add New Item'}</h2>
        <button type="button" onClick={onCancel} className="w-8 h-8 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors">✕</button>
      </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Item Name</label>
              <input required value={formData.item_name} onChange={e => setFormData({...formData, item_name: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              
              {/* Smart Parser Missing Models Banner */}
              {missingModels.length > 0 && (
                <div className="mt-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg flex flex-col gap-2 animate-in fade-in slide-in-from-top-1">
                  <div className="text-[11px] text-amber-500 font-bold uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Smart Detect: Missing Models
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {missingModels.map((m, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-surface border border-amber-500/20 px-2.5 py-1.5 rounded shadow-sm text-xs">
                        <span className="text-on-surface font-medium">{m.brandName} <span className="font-bold">{m.modelName}</span></span>
                        <button 
                          type="button" 
                          onClick={() => handleQuickCreate(m)}
                          disabled={isCreatingModel}
                          className="bg-amber-500 hover:bg-amber-600 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors disabled:opacity-50"
                        >
                          Quick Create
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Type</label>
              <select value={formData.item_type} onChange={e => setFormData({...formData, item_type: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all">
                <option value="retail">Retail</option>
                <option value="spare_part">Spare Part</option>
                <option value="phone">Phone</option>
              </select>
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Brand</label>
              <input value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="e.g. Apple" />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Barcode <span className="opacity-70">(leave blank to auto-generate)</span></label>
              <input value={formData.barcode} onChange={e => setFormData({...formData, barcode: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="e.g. 190198001029" />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">IMEI / Serial <span className="opacity-70">(Optional)</span></label>
              <input value={formData.imei_serial} onChange={e => setFormData({...formData, imei_serial: e.target.value})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="e.g. 359102983019827" />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Cost Price (DA)</label>
              <input type="number" required min="0" value={formData.cost_price} onChange={e => setFormData({...formData, cost_price: Number(e.target.value)})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Retail Price (DA)</label>
              <input type="number" required min="0" value={formData.retail_price} onChange={e => setFormData({...formData, retail_price: Number(e.target.value)})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
            </div>
            {!editingId && (
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface mb-1">Initial Stock</label>
                <input type="number" required min="0" value={formData.stock_quantity} onChange={e => setFormData({...formData, stock_quantity: Number(e.target.value)})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
              </div>
            )}
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface mb-1">Low Stock Threshold</label>
              <input type="number" required min="0" value={formData.low_stock_threshold} onChange={e => setFormData({...formData, low_stock_threshold: Number(e.target.value)})} className="w-full bg-surface-container-highest border border-outline-variant text-on-surface font-body-md px-3 py-2 rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
            </div>
            <div className="col-span-2">
              <label className="block font-label-sm text-label-sm text-on-surface mb-2">Compatible Devices</label>
              
              {/* Selected Devices Pills */}
              {formData.compatibility_device_ids.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4 p-3 bg-secondary-container/20 border border-primary/20 rounded-lg">
                  {formData.compatibility_device_ids.map(id => {
                    const brand = deviceBrands.find(b => b.models?.some((m: any) => m.id === id));
                    const model = brand?.models?.find((m: any) => m.id === id);
                    return model ? (
                      <span key={id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm text-[11px] font-bold">
                        {brand.name} {model.name}
                        <button 
                          type="button" 
                          onClick={() => setFormData(f => ({ ...f, compatibility_device_ids: f.compatibility_device_ids.filter(i => i !== id) }))}
                          className="ml-1 hover:text-on-primary/70 focus:outline-none"
                        >✕</button>
                      </span>
                    ) : null;
                  })}
                </div>
              )}

              <div className="flex gap-4 border border-outline-variant rounded-lg overflow-hidden h-64 bg-surface-container-lowest">
                {/* Brands List */}
                <div className="w-1/3 border-r border-outline-variant bg-surface overflow-y-auto custom-scrollbar">
                  {deviceBrands.map(brand => (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => setSelectedBrandId(brand.id)}
                      className={`w-full text-left px-4 py-3 font-body-md transition-colors border-b border-outline-variant/50 ${
                        selectedBrandId === brand.id 
                          ? "bg-secondary-container/30 text-primary border-l-4 border-l-primary font-bold" 
                          : "text-on-surface hover:bg-surface-container-low border-l-4 border-l-transparent"
                      }`}
                    >
                      {brand.name}
                    </button>
                  ))}
                </div>
                
                {/* Models Grid */}
                <div className="w-2/3 p-4 overflow-y-auto custom-scrollbar">
                  {selectedBrandId ? (
                    <div className="grid grid-cols-2 gap-2">
                      {deviceBrands.find(b => b.id === selectedBrandId)?.models?.map((model: any) => {
                        const isSelected = formData.compatibility_device_ids.includes(model.id);
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => {
                              const newIds = isSelected 
                                ? formData.compatibility_device_ids.filter(id => id !== model.id)
                                : [...formData.compatibility_device_ids, model.id];
                              setFormData({ ...formData, compatibility_device_ids: newIds });
                            }}
                            className={`px-3 py-2 font-label-sm text-label-sm font-bold rounded border transition-all text-left ${
                              isSelected 
                                ? "bg-primary border-primary text-on-primary shadow-sm" 
                                : "bg-surface border-outline-variant text-on-surface hover:border-primary/50"
                            }`}
                          >
                            {model.name}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-on-surface-variant/50 font-body-sm text-center px-4">
                      Select a brand to view and pick compatible models
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="pt-6 mt-6 border-t border-outline-variant flex justify-end gap-3">
            <button type="button" onClick={onCancel} className="px-6 py-2.5 font-label-lg text-label-lg font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 font-label-lg text-label-lg font-bold bg-primary text-on-primary hover:bg-surface-tint rounded-lg transition-colors shadow-sm">{editingId ? 'Save Changes' : 'Create Item'}</button>
          </div>
        </form>
    </div>
  );
}
