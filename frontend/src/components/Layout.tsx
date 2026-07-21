import React, { useEffect, useState, useRef } from 'react';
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
  Truck,
  Smartphone,
  ClipboardList,
  Search,
  Bell,
  Plus,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { api } from '../lib/api';
import { useTheme } from './ThemeContext';
import { useTranslation } from 'react-i18next';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, shopName } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  // Set RTL direction based on language
  useEffect(() => {
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
    localStorage.setItem('language', i18n.language);
  }, [i18n.language]);
  const [registerStatus, setRegisterStatus] = useState<'open' | 'closed' | 'checking'>('checking');
  
  // Notification state
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Global search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Record<string, any[]>>({});
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults({});
      setShowSearchResults(false);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
        setSearchResults(data.results || {});
        setShowSearchResults(true);
      } catch {
        // silently fail
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close search when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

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

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const notifs: any[] = [];

        // Low-stock items
        const { data: lowStock } = await api.get('/inventory/low-stock');
        if (lowStock && lowStock.length > 0) {
          lowStock.slice(0, 5).forEach((item: any) => {
            notifs.push({
              type: 'warning',
              title: 'Low Stock',
              message: `${item.item_name} — only ${item.stock_quantity} left (min: ${item.low_stock_threshold})`,
              action: () => navigate('/inventory'),
            });
          });
        }

        // Repairs ready for pickup
        const { data: kanban } = await api.get('/repairs/kanban');
        if (kanban?.ready && kanban.ready.length > 0) {
          kanban.ready.slice(0, 5).forEach((ticket: any) => {
            notifs.push({
              type: 'success',
              title: 'Ready for Pickup',
              message: `${ticket.device_brand} ${ticket.device_model} — ${ticket.customer_name}`,
              action: () => navigate('/repairs'),
            });
          });
        }

        setNotifications(notifs);
      } catch (err) {
        // Silently fail notifications
      }
    };

    fetchNotifications();
    // Refresh every 60s
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [navigate]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'ar' : 'en');
  };

  const navItems = [
    { name: t('nav.dashboard'), path: '/', icon: LayoutDashboard, roles: ['owner', 'manager', 'technician'] },
    { name: t('nav.pos'), path: '/pos', icon: ShoppingCart, roles: ['owner', 'manager', 'cashier'] },
    { name: t('nav.repairs'), path: '/repairs', icon: Wrench, roles: ['owner', 'manager', 'technician'] },
    { name: 'Fiche Technique', path: '/devices', icon: Smartphone, roles: ['owner', 'manager', 'technician', 'cashier'] },
    { name: t('nav.inventory'), path: '/inventory', icon: Package, roles: ['owner', 'manager', 'technician', 'cashier'] },
    { name: t('nav.customers'), path: '/customers', icon: Users, roles: ['owner', 'manager', 'technician', 'cashier'] },
    { name: t('nav.suppliers'), path: '/suppliers', icon: Truck, roles: ['owner', 'manager'] },
    { name: t('nav.purchases'), path: '/purchases', icon: ClipboardList, roles: ['owner', 'manager'] },
    { name: t('nav.reports'), path: '/reports', icon: FileText, roles: ['owner', 'manager'] },
    { name: t('nav.settings'), path: '/settings', icon: Settings, roles: ['owner'] },
  ];

  return (
    <div className="flex h-screen bg-background text-on-background font-sans overflow-hidden dir-auto">
      
      {/* SideNavBar Component */}
      <nav className="bg-surface dark:bg-surface-dim border-e border-outline-variant dark:border-outline w-[240px] h-screen fixed start-0 top-0 flex flex-col py-gutter px-unit z-50">
        <div className="px-4 py-6 border-b border-outline-variant mb-4">
          <div className="p-6 border-b border-outline-variant/30 flex items-center gap-3">
            <div className="text-primary flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>
                <path d="M12 11v6"/>
                <path d="M8 17h8"/>
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-on-surface">RSManager</h1>
              <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-primary mt-0.5">Professional</p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <div className="overflow-hidden">
              <h1 className="font-headline-md text-headline-md font-black text-primary dark:text-primary-fixed leading-tight truncate" title={shopName}>
                {shopName}
              </h1>
              <p className="font-label-sm text-label-sm text-on-surface-variant capitalize">{user?.role}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-1 custom-scrollbar">
          {navItems.map((item) => {
            if (item.roles && user && !item.roles.includes(user.role)) return null;
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) => clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg font-bold transition-all duration-200 group",
                  isActive 
                    ? "text-primary border-e-4 border-primary dark:text-primary-fixed dark:border-primary-fixed bg-secondary-container/20 ltr:translate-x-1 rtl:-translate-x-1" 
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                )}
              >
                <Icon className={clsx("w-5 h-5", window.location.pathname === item.path ? "text-primary dark:text-primary-fixed" : "text-on-surface-variant")} />
                <span className="font-label-sm text-label-sm">{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="p-4 border-t border-outline-variant mt-auto space-y-2">
          <button onClick={() => navigate('/repairs')} className="w-full bg-primary text-on-primary font-label-sm text-label-sm py-2.5 rounded-lg hover:bg-surface-tint transition-colors flex items-center justify-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" />
            New Repair Ticket
          </button>
          
          <button onClick={handleLogout} className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-error hover:bg-error-container transition-colors duration-200 group mt-2">
            <LogOut className="w-5 h-5" />
            <span className="font-label-sm text-label-sm">Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col ms-[240px] w-[calc(100%-240px)] h-screen overflow-hidden">
        
        {/* TopNavBar Component */}
        <header className="bg-surface-bright dark:bg-surface-container-lowest border-b border-outline-variant dark:border-outline sticky top-0 z-40 flex justify-between items-center h-16 px-margin-desktop transition-all duration-300 shrink-0">
          <div className="flex items-center gap-4">
            <span className="font-headline-md text-headline-md font-bold text-primary dark:text-primary-fixed">RSManager</span>
          </div>

          <div className="flex-1 max-w-md mx-8 hidden md:block" ref={searchRef}>
            <div className="relative group">
              <Search className={`w-5 h-5 absolute start-3 top-1/2 -translate-y-1/2 transition-colors ${isSearching ? 'text-primary animate-pulse' : 'text-on-surface-variant group-focus-within:text-primary'}`} />
              <input
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-2 ps-10 pe-4 text-on-surface text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-shadow"
                placeholder={t('common.search')}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onFocus={() => { if (Object.keys(searchResults).length > 0) setShowSearchResults(true); }}
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setSearchResults({}); setShowSearchResults(false); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Search Results Dropdown */}
              {showSearchResults && Object.keys(searchResults).length > 0 && (
                <div className="absolute top-[calc(100%+6px)] start-0 w-[480px] bg-surface border border-outline-variant rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="max-h-[420px] overflow-y-auto custom-scrollbar">
                    {([
                      { key: 'inventory', icon: '📦', label: 'Inventory' },
                      { key: 'customers', icon: '👤', label: 'Customers' },
                      { key: 'repairs', icon: '🔧', label: 'Repair Tickets' },
                      { key: 'purchases', icon: '🧾', label: 'Bon d\'Achat' },
                      { key: 'suppliers', icon: '🚚', label: 'Suppliers' },
                    ] as const).map(({ key, icon, label }) => {
                      const items = searchResults[key];
                      if (!items || items.length === 0) return null;
                      return (
                        <div key={key}>
                          <div className="px-4 py-2 bg-surface-container-low border-b border-outline-variant/50 flex items-center gap-2">
                            <span className="text-xs">{icon}</span>
                            <span className="font-label-sm text-label-sm font-bold text-on-surface-variant uppercase tracking-wide text-[10px]">{label}</span>
                            <span className="ml-auto text-[10px] font-bold bg-primary/10 text-primary rounded-full px-2 py-0.5">{items.length}</span>
                          </div>
                          {items.map((item: any) => (
                            <button
                              key={item.id}
                              onClick={() => { navigate(item.url); setShowSearchResults(false); setSearchQuery(''); }}
                              className="w-full text-left px-4 py-2.5 hover:bg-surface-container transition-colors flex flex-col gap-0.5 border-b border-outline-variant/20 last:border-0"
                            >
                              <span className="font-body-md text-sm font-semibold text-on-surface">{item.label}</span>
                              <span className="text-xs text-on-surface-variant">{item.sub}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                  <div className="px-4 py-2 bg-surface-container-low border-t border-outline-variant text-center">
                    <span className="text-xs text-on-surface-variant">Press <kbd className="px-1.5 py-0.5 bg-surface border border-outline-variant rounded text-[10px] font-mono">Esc</kbd> to close</span>
                  </div>
                </div>
              )}

              {/* No results */}
              {showSearchResults && searchQuery.length >= 2 && !isSearching && Object.keys(searchResults).length === 0 && (
                <div className="absolute top-[calc(100%+6px)] start-0 w-full bg-surface border border-outline-variant rounded-xl shadow-xl z-50 p-6 text-center">
                  <p className="text-sm text-on-surface-variant">No results for <strong className="text-on-surface">"{searchQuery}"</strong></p>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6">
            {registerStatus !== 'checking' && (
              <NavLink to="/register" className={clsx(
                "flex items-center px-4 py-1.5 rounded-full text-sm font-medium border transition-colors hover:shadow-sm",
                registerStatus === 'open' 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800" 
                  : "bg-error-container text-error border-error-container hover:bg-error"
              )}>
                <Wallet className="w-4 h-4 mr-2" />
                Register: {registerStatus.toUpperCase()}
              </NavLink>
            )}

            <div className="flex items-center gap-3">
              <button onClick={toggleLanguage} aria-label={t('header.toggle_lang')} className="font-bold text-sm text-on-surface-variant hover:text-primary dark:hover:text-primary-fixed transition-colors">
                {t('header.toggle_lang')}
              </button>

              <button onClick={toggleTheme} aria-label={t('header.toggle_theme')} className="text-on-surface-variant hover:text-primary dark:hover:text-primary-fixed transition-colors">
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  aria-label="notifications"
                  onClick={() => setShowNotifications(v => !v)}
                  className="text-on-surface-variant hover:text-primary dark:hover:text-primary-fixed transition-colors relative p-1"
                >
                  <Bell className="w-5 h-5" />
                  {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 w-4 h-4 bg-error text-on-error text-[9px] font-black rounded-full flex items-center justify-center">
                      {notifications.length > 9 ? '9+' : notifications.length}
                    </span>
                  )}
                </button>

                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-80 bg-surface border border-outline-variant rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-4 py-3 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
                      <span className="font-label-sm font-bold text-on-surface text-sm">Notifications</span>
                      <button onClick={() => setShowNotifications(false)} className="text-on-surface-variant hover:text-on-surface">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-outline-variant/30">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-on-surface-variant font-body-sm text-sm">
                          No notifications 🎉
                        </div>
                      ) : (
                        notifications.map((notif, i) => (
                          <button
                            key={i}
                            onClick={() => { notif.action?.(); setShowNotifications(false); }}
                            className="w-full text-left px-4 py-3 hover:bg-surface-container-low transition-colors flex gap-3 items-start"
                          >
                            <span className={clsx(
                              "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                              notif.type === 'warning' ? 'bg-amber-100 dark:bg-amber-900/40' : 'bg-emerald-100 dark:bg-emerald-900/40'
                            )}>
                              {notif.type === 'warning'
                                ? <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                : <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              }
                            </span>
                            <div>
                              <div className="font-label-sm font-bold text-on-surface text-xs">{notif.title}</div>
                              <div className="font-body-sm text-on-surface-variant text-xs leading-relaxed">{notif.message}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 border-i border-outline-variant pis-6">
              <button onClick={() => navigate('/pos')} className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors">{t('nav.pos')}</button>
              <div className="w-8 h-8 rounded-full overflow-hidden border border-outline-variant bg-primary-container text-on-primary-container flex items-center justify-center font-bold">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-background p-margin-desktop">
          <div className="page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
