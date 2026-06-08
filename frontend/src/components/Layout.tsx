import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Wrench, 
  Package, 
  Users, 
  FileText, 
  Settings, 
  LogOut,
  Wallet,
  Truck
} from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, shopName } = useAuth();
  const navigate = useNavigate();
  const [registerStatus, setRegisterStatus] = useState<'open' | 'closed' | 'checking'>('checking');

  useEffect(() => {
    const checkRegister = async () => {
      try {
        const { data } = await api.get('/finance/register/active');
        setRegisterStatus(data ? 'open' : 'closed');
      } catch (err) {
        setRegisterStatus('closed');
      }
    };
    checkRegister();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['owner', 'manager', 'technician'] },
    { name: 'Point of Sale', path: '/pos', icon: ShoppingCart, roles: ['owner', 'manager', 'cashier'] },
    { name: 'Repairs', path: '/repairs', icon: Wrench, roles: ['owner', 'manager', 'technician'] },
    { name: 'Inventory', path: '/inventory', icon: Package, roles: ['owner', 'manager', 'technician', 'cashier'] },
    { name: 'Customers', path: '/customers', icon: Users, roles: ['owner', 'manager', 'technician', 'cashier'] },
    { name: 'Suppliers', path: '/suppliers', icon: Truck, roles: ['owner', 'manager'] },
    { name: 'Reports', path: '/reports', icon: FileText, roles: ['owner', 'manager'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['owner'] },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shadow-2xl z-20">
        <div className="p-6 bg-slate-950">
          <h1 className="text-xl font-bold text-white tracking-tight truncate" title={shopName}>
            {shopName}
          </h1>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.roles && user && !item.roles.includes(user.role)) return null;
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) => clsx(
                  "flex items-center px-3 py-3 rounded-xl transition-all duration-200 group",
                  isActive 
                    ? "bg-brand-600 text-white shadow-lg shadow-brand-900/50" 
                    : "hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="w-5 h-5 mr-3" />
                <span className="font-medium">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 bg-slate-800/50 m-3 rounded-xl border border-slate-700">
          <div className="flex items-center mb-3">
            <div className="w-10 h-10 rounded-full bg-brand-600 flex items-center justify-center text-white font-bold text-lg">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="ml-3 overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
              <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center px-4 py-2 text-sm text-red-400 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm z-10">
          <div>
            {/* Contextual Title could go here */}
          </div>
          <div className="flex items-center space-x-4">
            {registerStatus !== 'checking' && (
              <NavLink to="/register" className={clsx(
                "flex items-center px-4 py-1.5 rounded-full text-sm font-medium border transition-colors hover:shadow-sm",
                registerStatus === 'open' 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" 
                  : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
              )}>
                <Wallet className="w-4 h-4 mr-2" />
                Register: {registerStatus.toUpperCase()}
              </NavLink>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
