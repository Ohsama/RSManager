import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Wallet, TrendingUp, Wrench, AlertTriangle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'cashier') {
      navigate('/pos', { replace: true });
      return;
    }
    const fetchMetrics = async () => {
      try {
        const { data } = await api.get('/dashboard/metrics');
        setMetrics(data);
      } catch (err) {
        console.error('Failed to fetch dashboard metrics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!metrics) {
    return <div className="text-slate-500">Failed to load dashboard data.</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-display text-3xl font-black text-primary mb-1 tracking-tight">{t('dashboard.title')}</h2>
          <p className="font-body-md text-on-surface-variant">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-container rounded-lg p-1 border border-outline-variant w-fit">
          <button className="px-3 py-1 rounded bg-surface border border-outline-variant text-primary font-bold shadow-sm text-sm">{t('dashboard.today')}</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp className="w-16 h-16 text-primary" />
          </div>
          <p className="font-label-sm text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">{t('dashboard.gross_revenue')}</p>
          <h3 className="font-headline-lg text-3xl font-black text-primary mb-2">{metrics.gross_revenue_today.toLocaleString()} DA</h3>
          <div className="flex items-center gap-1 text-emerald-600 font-bold text-xs bg-emerald-500/10 px-2 py-1 rounded w-fit">
            <span>{metrics.total_transactions_today} {t('dashboard.transactions')}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Wallet className="w-16 h-16 text-primary" />
          </div>
          <p className="font-label-sm text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">{t('dashboard.cash_in_drawer')}</p>
          <h3 className="font-headline-lg text-3xl font-black text-primary mb-2">{metrics.cash_in_drawer.toLocaleString()} DA</h3>
          <div className="flex items-center gap-1 text-blue-600 font-bold text-xs bg-blue-500/10 px-2 py-1 rounded w-fit">
            <span>{t('dashboard.open_sessions')}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group cursor-pointer" onClick={() => navigate('/repairs')}>
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500"></div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Wrench className="w-16 h-16 text-amber-500" />
          </div>
          <p className="font-label-sm text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 pl-2">{t('dashboard.open_repairs')}</p>
          <h3 className="font-headline-lg text-3xl font-black text-primary mb-2 pl-2">{metrics.total_open_repairs}</h3>
          <div className="flex items-center gap-1 text-amber-600 font-bold text-xs bg-amber-500/10 px-2 py-1 rounded w-fit ml-2">
            <span>{t('dashboard.view_board')} <ArrowRight className="w-3 h-3 inline ml-1"/></span>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group cursor-pointer" onClick={() => navigate('/inventory')}>
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-red-500"></div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <AlertTriangle className="w-16 h-16 text-red-500" />
          </div>
          <p className="font-label-sm text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 pl-2">{t('dashboard.low_stock_alerts')}</p>
          <h3 className="font-headline-lg text-3xl font-black text-primary mb-2 pl-2">{metrics.low_stock_alerts.length}</h3>
          <div className="flex items-center gap-1 text-red-600 font-bold text-xs bg-red-500/10 px-2 py-1 rounded w-fit ml-2">
            <span>{t('dashboard.restock_needed')} <ArrowRight className="w-3 h-3 inline ml-1"/></span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Recent Transactions */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h2 className="text-lg font-bold text-primary">{t('dashboard.recent_transactions')}</h2>
          </div>
          <div className="divide-y divide-outline-variant flex-1 overflow-y-auto max-h-[400px]">
            {metrics.recent_transactions.length === 0 ? (
              <div className="p-6 text-center text-on-surface-variant">{t('dashboard.no_transactions')}</div>
            ) : (
              metrics.recent_transactions.map((txn: any) => (
                <div key={txn.id} className="p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors">
                  <div>
                    <p className="font-bold text-primary">{txn.invoice_number}</p>
                    <p className="text-sm text-on-surface-variant">{txn.customer_name} • {txn.transaction_type.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{txn.total_amount.toLocaleString()} DA</p>
                    <p className="text-xs text-on-surface-variant opacity-70">{new Date(txn.created_at).toLocaleTimeString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock List */}
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden flex flex-col">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h2 className="text-lg font-bold text-primary">{t('dashboard.low_stock_items')}</h2>
          </div>
          <div className="divide-y divide-outline-variant flex-1 overflow-y-auto max-h-[400px]">
            {metrics.low_stock_alerts.length === 0 ? (
              <div className="p-6 text-center text-on-surface-variant">{t('dashboard.inventory_good')}</div>
            ) : (
              metrics.low_stock_alerts.slice(0, 5).map((item: any) => (
                <div key={item.id} className="p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors">
                  <div>
                    <p className="font-bold text-primary">{item.item_name}</p>
                    <p className="text-sm text-on-surface-variant capitalize">{item.item_type.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-500">{item.stock_quantity} {t('dashboard.left')}</p>
                    <p className="text-xs text-on-surface-variant opacity-70">{t('dashboard.threshold')}: {item.low_stock_threshold}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
