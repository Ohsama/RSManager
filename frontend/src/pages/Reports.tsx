import { useState } from 'react';
import { api } from '../lib/api';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Reports() {
  const { t } = useTranslation();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  const downloadReport = async () => {
    if (!startDate || !endDate) {
      alert(t('reports.alert_dates'));
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(`/reports/financial?start_date=${startDate}&end_date=${endDate}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rsmanager_report_${startDate}_to_${endDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      alert(t('reports.alert_failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 bg-slate-900 text-white flex items-center space-x-4">
          <FileSpreadsheet className="w-10 h-10 text-brand-400" />
          <div>
            <h1 className="text-2xl font-bold">{t('reports.title')}</h1>
            <p className="text-slate-400">{t('reports.subtitle')}</p>
          </div>
        </div>
        
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('reports.start_date')}</label>
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('reports.end_date')}</label>
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>
          
          <div className="pt-4">
            <button 
              onClick={downloadReport}
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center shadow-lg shadow-brand-200"
            >
              {loading ? (
                 <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <><Download className="w-5 h-5 mr-2" /> {t('reports.download_btn')}</>
              )}
            </button>
          </div>
          
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-600">
            <strong>{t('reports.whats_included')}</strong> {t('reports.included_desc')}
            <ul className="list-disc ml-5 mt-2 space-y-1">
              <li><strong>{t('reports.sales')}</strong> {t('reports.sales_desc')}</li>
              <li><strong>{t('reports.repairs')}</strong> {t('reports.repairs_desc')}</li>
              <li><strong>{t('reports.inventory')}</strong> {t('reports.inventory_desc')}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
