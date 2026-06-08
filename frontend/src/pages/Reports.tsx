import { useState } from 'react';
import { api } from '../lib/api';
import { Download, FileSpreadsheet } from 'lucide-react';

export default function Reports() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  const downloadReport = async () => {
    if (!startDate || !endDate) {
      alert("Please select both start and end dates.");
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
      alert("Failed to generate report.");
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
            <h1 className="text-2xl font-bold">Financial Reports</h1>
            <p className="text-slate-400">Export Sales, Repairs, and Inventory data to Excel.</p>
          </div>
        </div>
        
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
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
                <><Download className="w-5 h-5 mr-2" /> Download Excel Report</>
              )}
            </button>
          </div>
          
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-600">
            <strong>What's included?</strong> The Excel file contains 3 sheets:
            <ul className="list-disc ml-5 mt-2 space-y-1">
              <li><strong>Sales:</strong> Detailed breakdown of all POS transactions.</li>
              <li><strong>Repairs:</strong> All tickets created in the period, with parts cost and profit margins.</li>
              <li><strong>Inventory:</strong> Current snapshot of all stock levels and valuation.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
