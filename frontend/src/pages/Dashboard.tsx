import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Wallet, TrendingUp, Wrench, AlertTriangle, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Dashboard() {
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
        <div className="text-sm text-slate-500">Today's snapshot</div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Gross Revenue</p>
              <h3 className="text-2xl font-bold text-slate-900">{metrics.gross_revenue_today.toLocaleString()} DA</h3>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <TrendingUp className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
          <div className="mt-4 text-sm text-emerald-600 font-medium">From {metrics.total_transactions_today} transactions</div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Cash in Drawer</p>
              <h3 className="text-2xl font-bold text-slate-900">{metrics.cash_in_drawer.toLocaleString()} DA</h3>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl">
              <Wallet className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 text-sm text-blue-600 font-medium">Currently open sessions</div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Open Repairs</p>
              <h3 className="text-2xl font-bold text-slate-900">{metrics.total_open_repairs}</h3>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl">
              <Wrench className="w-6 h-6 text-amber-600" />
            </div>
          </div>
          <Link to="/repairs" className="mt-4 text-sm text-amber-600 font-medium hover:underline flex items-center">
            View kanban board <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Low Stock Alerts</p>
              <h3 className="text-2xl font-bold text-slate-900">{metrics.low_stock_alerts.length}</h3>
            </div>
            <div className="p-3 bg-red-50 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <Link to="/inventory" className="mt-4 text-sm text-red-600 font-medium hover:underline flex items-center">
            View inventory <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Recent Transactions</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.recent_transactions.length === 0 ? (
              <div className="p-6 text-center text-slate-500">No transactions today.</div>
            ) : (
              metrics.recent_transactions.map((txn: any) => (
                <div key={txn.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="font-medium text-slate-900">{txn.invoice_number}</p>
                    <p className="text-sm text-slate-500">{txn.customer_name} • {txn.transaction_type.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{txn.total_amount.toLocaleString()} DA</p>
                    <p className="text-xs text-slate-400">{new Date(txn.created_at).toLocaleTimeString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Low Stock Items</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.low_stock_alerts.length === 0 ? (
              <div className="p-6 text-center text-slate-500">Inventory levels look good.</div>
            ) : (
              metrics.low_stock_alerts.slice(0, 5).map((item: any) => (
                <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="font-medium text-slate-900">{item.item_name}</p>
                    <p className="text-sm text-slate-500 capitalize">{item.item_type.replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-600">{item.stock_quantity} left</p>
                    <p className="text-xs text-slate-400">Threshold: {item.low_stock_threshold}</p>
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
