import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Smartphone, Plus, Search, LayoutGrid, AlertCircle, Wrench, Package, Upload } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';

export default function Devices() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<any | null>(null);
  const [selectedModel, setSelectedModel] = useState<any | null>(null);
  const [compatibleParts, setCompatibleParts] = useState<any[]>([]);

  // Modals
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [showModelModal, setShowModelModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newModel, setNewModel] = useState({ name: '', release_year: 2024, image_url: '', specs: { screen_type: '', processor: '', ram: '', storage: '', battery: '', os_version: '', camera: '' } });
  const [isUploading, setIsUploading] = useState(false);

  const fetchBrands = async () => {
    try {
      const { data } = await api.get('/devices/brands');
      setBrands(data);
    } catch (err) {
      console.error('Failed to fetch brands', err);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    try {
      const { data } = await api.get(`/devices/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectDevice = async (device: any) => {
    setSelectedModel(device);
    try {
      const { data } = await api.get(`/devices/${device.id}/compatible-parts`);
      setCompatibleParts(data);
    } catch (err) {
      console.error(err);
      setCompatibleParts([]);
    }
  };

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/devices/brands', { name: newBrandName });
      setShowBrandModal(false);
      setNewBrandName('');
      fetchBrands();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create brand');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setIsUploading(true);
    try {
      const { data } = await api.post('/upload/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setNewModel({ ...newModel, image_url: data.url });
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBrand) return;
    try {
      await api.post(`/devices/brands/${selectedBrand}/models`, {
        ...newModel,
        release_year: parseInt(newModel.release_year.toString())
      });
      setNewModel({ name: '', release_year: 2024, image_url: '', specs: { screen_type: '', processor: '', ram: '', storage: '', battery: '', os_version: '', camera: '' } });
      setShowModelModal(false);
      fetchBrands();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create model');
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">{t('devices.title')}</h1>
          <p className="text-slate-500 mt-1 font-medium">{t('devices.subtitle')}</p>
        </div>
        {user?.role !== 'cashier' && user?.role !== 'technician' && (
          <button 
            onClick={() => setShowBrandModal(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl flex items-center shadow-sm font-semibold transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" /> {t('devices.add_brand')}
          </button>
        )}
      </div>

      <div className="flex gap-6 flex-1 overflow-hidden">
        <div className="w-1/3 flex flex-col gap-4 border-r border-slate-200 pr-6">
          <form onSubmit={handleSearch} className="flex">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                placeholder={t('devices.search_placeholder')} 
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-shadow"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="ml-2 px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 transition-colors">
              {t('devices.search')}
            </button>
          </form>
          
          <div className="flex-1 overflow-y-auto p-2">
            {isSearching ? (
              <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
            ) : searchQuery ? (
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-2">{t('devices.search_results')}</h3>
                {searchResults.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm bg-white rounded-xl border border-slate-100">{t('devices.no_devices_found')}</div>
                ) : (
                  <div className="space-y-2">
                    {searchResults.map((device) => (
                      <div 
                        key={device.id} 
                        onClick={() => handleSelectDevice(device)}
                        className="bg-white p-3 rounded-xl border border-slate-200 hover:border-brand-500 hover:shadow-md cursor-pointer transition-all flex items-center gap-3"
                      >
                        <Smartphone className="w-5 h-5 text-slate-400" />
                        <h4 className="font-bold text-slate-900 text-sm">{device.brand_name} {device.name}</h4>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-2">{t('devices.browse_brands')}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {brands.map(brand => (
                    <div 
                      key={brand.id}
                      onClick={() => setSelectedBrand(brand.id)}
                      className={clsx(
                        "p-4 rounded-xl border cursor-pointer transition-all text-center",
                        selectedBrand === brand.id 
                          ? "bg-slate-900 border-slate-900 text-white shadow-md"
                          : "bg-white border-slate-200 hover:border-brand-300 hover:shadow-sm"
                      )}
                    >
                      <h4 className="font-bold">{brand.name}</h4>
                      <p className={clsx("text-xs mt-1", selectedBrand === brand.id ? "text-slate-300" : "text-slate-500")}>
                        {brand.models?.length || 0} {t('devices.models_count')}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedBrand && (
                  <div className="mt-6">
                    <div className="flex justify-between items-center mb-3 px-2">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        {brands.find(b => b.id === selectedBrand)?.name} {t('devices.models', 'Models')}
                      </h3>
                      {user?.role !== 'cashier' && user?.role !== 'technician' && (
                        <button 
                          onClick={() => setShowModelModal(true)}
                          className="text-brand-500 hover:text-brand-600 text-xs font-bold flex items-center"
                        >
                          <Plus className="w-3 h-3 mr-1" /> {t('devices.add_model', 'Add Model')}
                        </button>
                      )}
                    </div>
                    
                    {brands.find(b => b.id === selectedBrand)?.models?.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 text-sm bg-slate-50 rounded-xl border border-slate-100 border-dashed">
                        {t('devices.no_models_yet', 'No models yet')}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {brands.find(b => b.id === selectedBrand)?.models?.map((model: any) => (
                          <div 
                            key={model.id}
                            onClick={() => handleSelectDevice({...model, brand_id: selectedBrand, brand_name: brands.find(b => b.id === selectedBrand)?.name})}
                            className={clsx(
                              "bg-white p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3",
                              selectedModel?.id === model.id ? "border-brand-500 shadow-md ring-1 ring-brand-500" : "border-slate-200 hover:border-brand-300"
                            )}
                          >
                            <Smartphone className={clsx("w-5 h-5", selectedModel?.id === model.id ? "text-brand-500" : "text-slate-400")} />
                            <h4 className={clsx("font-bold text-sm", selectedModel?.id === model.id ? "text-brand-700" : "text-slate-900")}>
                              {model.name}
                            </h4>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="w-2/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
            <h3 className="font-bold text-slate-800 flex items-center">
              <LayoutGrid className="w-4 h-4 mr-2 text-brand-500" />
              {t('devices.fiche_technique')}
            </h3>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
            {selectedModel ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <div className="flex items-center">
                    {selectedModel.image_url ? (
                      <img src={selectedModel.image_url} alt={selectedModel.name} className="w-24 h-24 object-contain mr-6 bg-slate-50 rounded-xl p-2" />
                    ) : (
                      <div className="w-24 h-24 bg-slate-100 rounded-xl mr-6 flex items-center justify-center border border-slate-200">
                        <Smartphone className="w-10 h-10 text-slate-300" />
                      </div>
                    )}
                    <div>
                      <h2 className="text-2xl font-black text-slate-900">{selectedModel.name}</h2>
                      <p className="text-slate-500 font-medium">{brands.find(b => b.id === selectedModel.brand_id)?.name}</p>
                      <div className="mt-2 inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                        {t('devices.released')} {selectedModel.release_year || t('devices.unknown')}
                      </div>
                    </div>
                  </div>
                </div>

                {selectedModel.specs ? (
                  <div className="grid grid-cols-2 gap-4">
                    {selectedModel.specs.screen_type && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.screen_type')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.screen_type}</p></div>
                    )}
                    {selectedModel.specs.processor && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.processor')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.processor}</p></div>
                    )}
                    {selectedModel.specs.ram && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.ram')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.ram}</p></div>
                    )}
                    {selectedModel.specs.storage && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.rom')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.storage}</p></div>
                    )}
                    {selectedModel.specs.battery && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.battery')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.battery}</p></div>
                    )}
                    {selectedModel.specs.os_version && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.os_version')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.os_version}</p></div>
                    )}
                    {selectedModel.specs.camera && (
                      <div className="col-span-2 bg-slate-50 p-3 rounded-lg border border-slate-100"><p className="text-xs text-slate-500 mb-1">{t('devices.camera')}</p><p className="font-medium text-sm text-slate-800">{selectedModel.specs.camera}</p></div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-xl border border-slate-100 border-dashed">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">{t('devices.no_specs')}</p>
                  </div>
                )}

                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                    <Wrench className="w-5 h-5 mr-2 text-brand-500" />
                    {t('devices.compatible_parts')}
                  </h3>
                  
                  {compatibleParts.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                      <Package className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p>{t('devices.no_parts_linked')}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {compatibleParts.map(part => (
                        <div key={part.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex justify-between items-center">
                          <h4 className="font-bold text-slate-900 text-sm">{part.item_name}</h4>
                          <div className="text-right">
                            <p className="font-bold text-slate-800">{part.price.toFixed(2)} DZD</p>
                            <p className="text-xs font-medium text-slate-500 mt-1">{t('devices.stock')} {part.quantity}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 h-full p-8 text-center">
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-4">
                  <Smartphone className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-lg font-bold text-slate-600 mb-2">{t('devices.no_device_selected')}</h3>
                <p className="max-w-xs">{t('devices.browse_or_search')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showBrandModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-800">{t('devices.add_new_brand')}</h2>
              <button onClick={() => setShowBrandModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateBrand} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('devices.brand_name')}</label>
                <input required autoFocus type="text" value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all" placeholder="e.g. Apple, Samsung" />
              </div>
              <div className="pt-4 mt-6 border-t border-slate-100 flex justify-end gap-3">
                <button type="button" onClick={() => setShowBrandModal(false)} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">{t('common.cancel')}</button>
                <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm transition-colors">{t('devices.save_brand')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModelModal && selectedBrand && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <h2 className="text-xl font-bold text-slate-800">{t('devices.add_model_to')} {brands.find(b => b.id === selectedBrand)?.name}</h2>
              <button onClick={() => setShowModelModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                ✕
              </button>
            </div>
            
            <div className="overflow-y-auto p-6">
              <form onSubmit={handleCreateModel} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{t('devices.model_name')}</label>
                      <input required autoFocus type="text" value={newModel.name} onChange={(e) => setNewModel({...newModel, name: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all" placeholder="e.g. iPhone 15 Pro Max" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{t('devices.release_year')}</label>
                      <input type="number" min="2000" max="2030" value={newModel.release_year} onChange={(e) => setNewModel({...newModel, release_year: parseInt(e.target.value)})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">{t('devices.image_url')}</label>
                      <div className="flex items-center gap-3">
                        <label className="flex-1 cursor-pointer bg-slate-50 border border-slate-200 border-dashed rounded-xl p-4 flex flex-col items-center justify-center hover:bg-slate-100 transition-colors">
                          <Upload className="w-6 h-6 text-slate-400 mb-2" />
                          <span className="text-sm text-slate-500 font-medium">
                            {isUploading ? t('common.uploading') || 'Uploading...' : t('common.upload_photo') || 'Upload Photo'}
                          </span>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                        </label>
                        {newModel.image_url && (
                          <div className="w-24 h-24 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                            <img src={`http://localhost:8000${newModel.image_url}`} alt="Preview" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = newModel.image_url; }} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Specifications */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">{t('devices.specifications') || 'Specifications (Optional)'}</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.ram') || 'RAM'}</label>
                        <input type="text" value={newModel.specs.ram} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, ram: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder="e.g. 8GB" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.rom') || 'ROM (Storage)'}</label>
                        <input type="text" value={newModel.specs.storage} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, storage: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder="e.g. 256GB" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.screen_type') || 'Screen Size'}</label>
                        <input type="text" value={newModel.specs.screen_type} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, screen_type: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder='e.g. 6.7" OLED' />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.battery') || 'Battery Capacity'}</label>
                        <input type="text" value={newModel.specs.battery} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, battery: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder="e.g. 5000mAh" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.processor') || 'Processor'}</label>
                        <input type="text" value={newModel.specs.processor} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, processor: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder="e.g. Snapdragon 8 Gen 2" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-slate-500 mb-1">{t('devices.camera') || 'Camera'}</label>
                        <input type="text" value={newModel.specs.camera} onChange={(e) => setNewModel({...newModel, specs: {...newModel.specs, camera: e.target.value}})} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm" placeholder="e.g. 200MP Main + 12MP UW" />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="pt-4 mt-6 border-t border-slate-100 flex justify-end gap-3">
                  <button type="button" onClick={() => setShowModelModal(false)} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">{t('suppliers.cancel')}</button>
                  <button type="submit" disabled={isUploading} className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm transition-colors disabled:opacity-50">{t('devices.save_model')}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
