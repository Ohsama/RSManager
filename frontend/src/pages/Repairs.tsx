import React, { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Smartphone, Printer, FileText, Tag, GripVertical, CheckCircle, Search, X } from 'lucide-react';
import clsx from 'clsx';
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { useTranslation } from 'react-i18next';

const STATUSES = ['received', 'diagnosed', 'awaiting_parts', 'in_progress', 'testing', 'ready'];



export default function Repairs() {
  const { t } = useTranslation();
  const [board, setBoard] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  
  // Quick Create Customer State
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ full_name: '', phone: '', email: '' });

  // Kanban Transition Modals
  const [readyCostModal, setReadyCostModal] = useState<{ticketId: number, currentStatus: string} | null>(null);
  const [repairCost, setRepairCost] = useState('');
  const [collectedModal, setCollectedModal] = useState<{ticket: any, currentStatus: string} | null>(null);

  // DndKit Setup
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as number);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const ticketId = active.id as number;
    const newStatus = over.id as string;
    
    // Find current status to prevent unnecessary updates
    let currentStatus = null;
    for (const status in board) {
      if (board[status].find(t => t.id === ticketId)) {
        currentStatus = status;
        break;
      }
    }

    if (currentStatus !== newStatus) {
      if (newStatus === 'ready') {
        setReadyCostModal({ ticketId, currentStatus: currentStatus! });
        return;
      }
      
      if (newStatus === 'collected') {
        const ticket = board[currentStatus!].find(t => t.id === ticketId);
        setCollectedModal({ ticket, currentStatus: currentStatus! });
        return;
      }

      // Optimistic update for other statuses
      setBoard(prev => {
        const newBoard = { ...prev };
        const ticket = newBoard[currentStatus!].find(t => t.id === ticketId);
        newBoard[currentStatus!] = newBoard[currentStatus!].filter(t => t.id !== ticketId);
        if (ticket) {
          newBoard[newStatus] = [...(newBoard[newStatus] || []), { ...ticket, current_status: newStatus }];
        }
        return newBoard;
      });
      handleStatusChange(ticketId, newStatus);
    }
  };

  // Form State
  const [formData, setFormData] = useState({
    customer_id: '',
    device_brand: '',
    device_model: '',
    imei_serial: '',
    lock_type: 'none',
    security_lock: '',
    reported_fault: '',
    intake_condition_notes: '',
    checklist_cracked_screen: false,
    checklist_face_id: false,
    checklist_fingerprint: false,
    checklist_missing_buttons: false,
  });

  const [newTicket, setNewTicket] = useState<any | null>(null);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  
  // Barcode Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedTicket, setSearchedTicket] = useState<any>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [archivedTickets, setArchivedTickets] = useState<any[]>([]);

  // Kanban Detail Popup
  const [selectedTicketDetails, setSelectedTicketDetails] = useState<any>(null);

  const handlePrintLabel = async (ticketId: number) => {
    const pdfUrl = `http://localhost:8000/api/repairs/${ticketId}/label/pdf`;
    // @ts-ignore
    if (window.pywebview && window.pywebview.api && window.pywebview.api.print_pdf_url) {
      // @ts-ignore
      await window.pywebview.api.print_pdf_url(pdfUrl);
    } else {
      await openPdfInline(`/repairs/${ticketId}/label/pdf`);
    }
  };

  const handlePrintReceipt = async (ticketId: number) => {
    const pdfUrl = `http://localhost:8000/api/repairs/${ticketId}/receipt/pdf`;
    // @ts-ignore
    if (window.pywebview && window.pywebview.api && window.pywebview.api.print_pdf_url) {
      // @ts-ignore
      await window.pywebview.api.print_pdf_url(pdfUrl);
    } else {
      await openPdfInline(`/repairs/${ticketId}/receipt/pdf`);
    }
  };

  const fetchKanban = async () => {
    try {
      const { data } = await api.get('/repairs/kanban');
      setBoard(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const { data } = await api.get('/customers');
      setCustomers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (searchQuery.trim() === '') return;
      const { data } = await api.get(`/repairs/search?q=${searchQuery}`);
      if (data && data.length > 0) {
        setSearchedTicket(data[0]);
      } else {
        alert('Ticket not found.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchArchived = async () => {
    try {
      // Fetch tickets that are collected or unrepairable
      const { data } = await api.get('/repairs/history');
      setArchivedTickets(data);
    } catch (err) {
      console.error('Failed to fetch archived tickets', err);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (showArchived) {
      fetchArchived();
    } else {
      fetchKanban();
    }
  }, [showArchived]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/customers', newCustomer);
      await fetchCustomers();
      setFormData(prev => ({ ...prev, customer_id: data.id.toString() }));
      setShowCustomerModal(false);
      setNewCustomer({ full_name: '', phone: '', email: '' });
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create customer');
    }
  };

  const handleStatusChange = async (ticketId: number, newStatus: string) => {
    try {
      await api.put(`/repairs/${ticketId}/status`, { new_status: newStatus });
      fetchKanban();

      if (newStatus === 'ready' || newStatus === 'unrepairable') {
        let foundTicket: any = null;
        for (const status in board) {
          foundTicket = board[status].find((t: any) => t.id === ticketId);
          if (foundTicket) break;
        }
        if (foundTicket && foundTicket.customer_phone) {
          const isRepaired = newStatus === 'ready';
          const cost = foundTicket.estimated_cost || 0;
          const msg = isRepaired 
            ? `Hello ${foundTicket.customer_name}, your ${foundTicket.device_brand} ${foundTicket.device_model} is repaired and ready for pickup. Total cost: ${cost} DA.` 
            : `Hello ${foundTicket.customer_name}, unfortunately your ${foundTicket.device_brand} ${foundTicket.device_model} is unrepairable. Please come pick it up.`;
          
          if (window.confirm(`Ticket is ${newStatus.toUpperCase()}.\n\nDo you want to send a WhatsApp notification to ${foundTicket.customer_phone}?`)) {
            // Use whatsapp:// directly for desktop apps, with wa.me as fallback not needed since whatsapp:// handles the system intent
            const cleanedPhone = foundTicket.customer_phone.replace(/\D/g, '');
            window.open(`whatsapp://send?phone=${cleanedPhone}&text=${encodeURIComponent(msg)}`, '_self');
          }
        }
      }
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleReadyCostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!readyCostModal) return;
    try {
      await api.put(`/repairs/${readyCostModal.ticketId}/cost`, { total_cost: parseFloat(repairCost) || 0 });
      await handleStatusChange(readyCostModal.ticketId, 'ready');
      setReadyCostModal(null);
      setRepairCost('');
    } catch (err) {
      alert('Failed to update cost and status');
    }
  };

  const handleCollectedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectedModal) return;
    try {
      await handleStatusChange(collectedModal.ticket.id, 'collected');
      setCollectedModal(null);
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        intake_checklist: {
          cracked_screen: formData.checklist_cracked_screen,
          face_id_works: formData.checklist_face_id,
          fingerprint_works: formData.checklist_fingerprint,
          missing_buttons: formData.checklist_missing_buttons,
        }
      };
      
      const { data } = await api.post('/repairs', payload);
      setNewTicket(data);
      setShowModal(false);
      setShowPrintDialog(true);
      fetchKanban();
      setFormData({
        customer_id: '',
        device_brand: '',
        device_model: '',
        imei_serial: '',
        lock_type: 'none',
        security_lock: '',
        reported_fault: '',
        intake_condition_notes: '',
        checklist_cracked_screen: false,
        checklist_face_id: false,
        checklist_fingerprint: false,
        checklist_missing_buttons: false,
      });
    } catch (err) {
      alert('Failed to create ticket');
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-gutter flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="font-display text-display text-on-surface">{t('repairs.title')}</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">{t('repairs.subtitle')}</p>
        </div>
        
        <div className="flex items-center gap-4">
          <form onSubmit={handleSearch} className="relative w-64 group">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors" />
            <input 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-2 pl-10 pr-4 font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-shadow" 
              placeholder={t('repairs.scan_barcode')} 
            />
          </form>
          <button 
            onClick={() => setShowArchived(!showArchived)} 
            className={`font-label-sm text-label-sm px-5 py-2.5 rounded-lg font-bold transition-colors shadow-sm flex items-center gap-2 h-[42px] border ${showArchived ? 'bg-secondary text-on-secondary border-secondary' : 'bg-surface-container border-outline-variant text-on-surface hover:bg-surface-container-high'}`}
          >
            <CheckCircle className="w-5 h-5" /> {showArchived ? t('repairs.active_tickets') : t('repairs.archived_tickets')}
          </button>
          {!showArchived && (
            <button 
              onClick={() => setShowModal(true)} 
              className="font-label-sm text-label-sm px-5 py-2.5 bg-primary text-on-primary rounded-lg font-bold hover:bg-surface-tint transition-colors shadow-sm flex items-center gap-2 h-[42px]"
            >
              <Plus className="w-5 h-5" /> {t('repairs.new_ticket')}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : showArchived ? (
        <div className="flex-1 overflow-y-auto bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {archivedTickets.filter(ticket => 
            !searchQuery || 
            ticket.ticket_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
            (ticket.device_brand && ticket.device_brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (ticket.device_model && ticket.device_model.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (ticket.customer_name && ticket.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
          ).length === 0 ? (
            <div className="col-span-full text-center p-8 text-on-surface-variant font-medium">{t('repairs.no_archived')}</div>
          ) : (
            archivedTickets.filter(ticket => 
              !searchQuery || 
              ticket.ticket_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
              (ticket.device_brand && ticket.device_brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (ticket.device_model && ticket.device_model.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (ticket.customer_name && ticket.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
            ).map(ticket => (
              <div key={ticket.id} className="bg-surface-container border border-outline-variant p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className={`absolute left-0 top-0 bottom-0 w-[4px] ${ticket.current_status === 'collected' ? 'bg-emerald-500' : 'bg-error'}`}></div>
                <div className="flex justify-between items-start mb-2 pl-2">
                  <span className="font-label-sm text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">#{ticket.ticket_number}</span>
                  <span className={`font-label-sm text-[10px] uppercase tracking-wider font-bold ${ticket.current_status === 'collected' ? 'text-emerald-600' : 'text-error'}`}>{ticket.current_status}</span>
                </div>
                <h4 className="font-headline-sm text-sm font-bold text-on-surface flex items-center pl-2 mb-1">
                  <Smartphone className="w-4 h-4 mr-2 text-on-surface-variant" />
                  {ticket.device_brand} {ticket.device_model}
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant line-clamp-2 pl-2 mb-3">{ticket.reported_fault}</p>
                <div className="pt-3 border-t border-outline-variant/50 pl-2 text-[11px] text-on-surface-variant font-medium">
                  <div className="flex justify-between items-center mb-1">
                    <span>{t('repairs.customer')}: {ticket.customer_name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>{t('repairs.date')}: {new Date(ticket.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-auto kanban-container pb-4">
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4" style={{minHeight: 'calc(100vh - 220px)'}}>
              {STATUSES.map(status => (
                <KanbanColumn 
                  key={status} 
                  status={status} 
                  tickets={board[status] || []}
                  onPrintLabel={handlePrintLabel}
                  onPrintReceipt={handlePrintReceipt}
                  onCardClick={(ticket: any) => setSelectedTicketDetails(ticket)}
                />
              ))}
            </div>
            
            {/* Drag Overlay to keep card on top */}
            <DragOverlay>
              {activeId ? (() => {
                let activeTicket = null;
                let activeStatus = '';
                for (const status in board) {
                  const found = board[status].find(t => t.id === activeId);
                  if (found) {
                    activeTicket = found;
                    activeStatus = status;
                    break;
                  }
                }
                return activeTicket ? (
                  <KanbanCard 
                    ticket={activeTicket} 
                    status={activeStatus} 
                    onPrintLabel={() => {}} 
                    onPrintReceipt={() => {}} 
                    isOverlay
                  />
                ) : null;
              })() : null}
            </DragOverlay>
          </DndContext>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">Create Repair Ticket</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="ticket-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Customer</label>
                  <select required value={formData.customer_id} onChange={e => setFormData({...formData, customer_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                    <option value="">Select Customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>)}
                  </select>
                  <button type="button" onClick={() => setShowCustomerModal(true)} className="text-xs text-brand-600 mt-1 hover:underline font-medium">+ or create new customer</button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Device Brand</label>
                    <input required value={formData.device_brand} onChange={e => setFormData({...formData, device_brand: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Apple, Samsung..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Device Model</label>
                    <input required value={formData.device_model} onChange={e => setFormData({...formData, device_model: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="iPhone 13 Pro" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">IMEI / Serial (Optional)</label>
                  <input value={formData.imei_serial} onChange={e => setFormData({...formData, imei_serial: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Lock Type</label>
                    <select value={formData.lock_type} onChange={e => setFormData({...formData, lock_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                      <option value="none">None</option>
                      <option value="pin">PIN</option>
                      <option value="pattern">Pattern</option>
                      <option value="password">Password</option>
                      <option value="refused">Refused to provide</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Passcode</label>
                    <input value={formData.security_lock} onChange={e => setFormData({...formData, security_lock: e.target.value})} className="w-full px-3 py-2 border rounded-lg" disabled={formData.lock_type === 'none' || formData.lock_type === 'refused'} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Reported Fault</label>
                    <textarea required value={formData.reported_fault} onChange={e => setFormData({...formData, reported_fault: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={3} placeholder="Customer says..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Intake Condition Notes</label>
                    <textarea value={formData.intake_condition_notes} onChange={e => setFormData({...formData, intake_condition_notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={3} placeholder="Cracked screen, dent on bottom left..." />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Device Condition Checklist</label>
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={formData.checklist_cracked_screen} onChange={e => setFormData({...formData, checklist_cracked_screen: e.target.checked})} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span>Cracked Screen</span>
                    </label>
                    <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={formData.checklist_face_id} onChange={e => setFormData({...formData, checklist_face_id: e.target.checked})} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span>Face ID / Biometrics Work</span>
                    </label>
                    <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={formData.checklist_fingerprint} onChange={e => setFormData({...formData, checklist_fingerprint: e.target.checked})} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span>Fingerprint Works</span>
                    </label>
                    <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={formData.checklist_missing_buttons} onChange={e => setFormData({...formData, checklist_missing_buttons: e.target.checked})} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span>Missing/Broken Buttons</span>
                    </label>
                  </div>
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 shrink-0">
              <button form="ticket-form" type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-xl font-medium">
                Create Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-creation Print Dialog */}
      {showPrintDialog && newTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-6 bg-emerald-50 border-b border-emerald-100">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center mr-4 shrink-0">
                  <Printer className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Ticket Created!</h3>
                  <p className="text-sm text-slate-600">#{newTicket.ticket_number} — {newTicket.device_brand} {newTicket.device_model}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-sm text-slate-500 text-center mb-4">What would you like to print?</p>
              
              <button
                onClick={() => { handlePrintLabel(newTicket.id); }}
                className="w-full flex items-center bg-slate-900 hover:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-sm transition-colors"
              >
                <Tag className="w-5 h-5 mr-3 text-slate-400" />
                <div className="text-left">
                  <p className="font-semibold text-sm">Phone Sticker Label</p>
                  <p className="text-[11px] text-slate-400">Small label to stick directly on the phone</p>
                </div>
              </button>

              <button
                onClick={() => { handlePrintReceipt(newTicket.id); }}
                className="w-full flex items-center bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 rounded-xl shadow-sm transition-colors"
              >
                <FileText className="w-5 h-5 mr-3 text-brand-200" />
                <div className="text-left">
                  <p className="font-semibold text-sm">Client Deposit Receipt (A5)</p>
                  <p className="text-[11px] text-brand-200">Bon de réception for the client to keep</p>
                </div>
              </button>

              <button
                onClick={() => setShowPrintDialog(false)}
                className="w-full text-slate-400 hover:text-slate-600 text-sm py-2 transition-colors"
              >
                Skip Printing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Ticket Kanban Popup */}
      {selectedTicketDetails && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-surface-container-lowest rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-outline-variant flex justify-between items-center bg-surface-container-low shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-label-sm text-[10px] uppercase tracking-wider text-on-surface-variant font-bold bg-surface-container px-2 py-1 rounded">#{selectedTicketDetails.ticket_number}</span>
                <span className="font-label-sm text-[10px] uppercase tracking-wider font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">{selectedTicketDetails.current_status.replace('_', ' ')}</span>
              </div>
              <button onClick={() => setSelectedTicketDetails(null)} className="text-on-surface-variant hover:text-on-surface bg-surface-container hover:bg-surface-container-high p-1.5 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
              <div>
                <h3 className="font-headline-md font-bold text-on-surface flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-primary" />
                  {selectedTicketDetails.device_brand} {selectedTicketDetails.device_model}
                </h3>
                <p className="font-body-md text-on-surface-variant mt-2 bg-surface-container p-3 rounded-lg border border-outline-variant/50">
                  {selectedTicketDetails.reported_fault}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-surface-container p-4 rounded-xl border border-outline-variant">
                  <p className="font-label-sm text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">Customer</p>
                  <p className="font-body-md font-bold text-on-surface">{selectedTicketDetails.customer_name}</p>
                  <p className="font-body-sm text-on-surface-variant">{selectedTicketDetails.customer_phone}</p>
                </div>
                <div className="bg-surface-container p-4 rounded-xl border border-outline-variant">
                  <p className="font-label-sm text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">Date Received</p>
                  <p className="font-body-md font-bold text-on-surface">{new Date(selectedTicketDetails.created_at).toLocaleDateString()}</p>
                  {selectedTicketDetails.estimated_cost > 0 && (
                    <p className="font-body-sm font-bold text-primary mt-1">Est. Cost: {selectedTicketDetails.estimated_cost} DA</p>
                  )}
                </div>
              </div>

              {selectedTicketDetails.intake_condition_notes && (
                <div>
                  <p className="font-label-sm text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-1">Intake Notes</p>
                  <p className="font-body-sm text-on-surface-variant italic">"{selectedTicketDetails.intake_condition_notes}"</p>
                </div>
              )}
            </div>

            <div className="p-5 bg-surface-container-low border-t border-outline-variant flex flex-col sm:flex-row gap-3">
              {STATUSES.indexOf(selectedTicketDetails.current_status) < STATUSES.length - 1 && (
                <button
                  onClick={() => {
                    const currentIdx = STATUSES.indexOf(selectedTicketDetails.current_status);
                    const nextStatus = STATUSES[currentIdx + 1];
                    setSelectedTicketDetails(null);
                    if (nextStatus === 'ready') {
                      setReadyCostModal({ ticketId: selectedTicketDetails.id, currentStatus: selectedTicketDetails.current_status });
                    } else {
                      handleStatusChange(selectedTicketDetails.id, nextStatus);
                    }
                  }}
                  className="flex-1 bg-primary hover:bg-surface-tint text-on-primary py-2.5 rounded-lg font-bold transition-colors flex items-center justify-center gap-2"
                >
                  Move to {STATUSES[STATUSES.indexOf(selectedTicketDetails.current_status) + 1].replace('_', ' ')}
                  <CheckCircle className="w-4 h-4" />
                </button>
              )}
              {selectedTicketDetails.current_status === 'ready' && (
                <button
                  onClick={async () => {
                    if (confirm('Mark as Collected / Withdrawn? This will archive the ticket.')) {
                      try {
                        setSelectedTicketDetails(null);
                        await api.put(`/repairs/${selectedTicketDetails.id}/status`, { new_status: 'collected' });
                        window.location.reload();
                      } catch (err) {
                        alert('Failed to archive ticket');
                      }
                    }
                  }}
                  className="flex-1 bg-primary hover:bg-surface-tint text-on-primary py-2.5 rounded-lg font-bold transition-colors flex items-center justify-center gap-2"
                >
                  Mark Collected
                </button>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => handlePrintLabel(selectedTicketDetails.id)}
                  className="px-4 py-2 bg-surface-container hover:bg-surface-container-high border border-outline-variant rounded-lg font-bold text-on-surface-variant transition-colors flex flex-col items-center justify-center"
                >
                  <Tag className="w-4 h-4 mb-0.5" />
                  <span className="text-[10px]">Sticker</span>
                </button>
                <button
                  onClick={() => handlePrintReceipt(selectedTicketDetails.id)}
                  className="px-4 py-2 bg-surface-container hover:bg-surface-container-high border border-outline-variant rounded-lg font-bold text-on-surface-variant transition-colors flex flex-col items-center justify-center"
                >
                  <FileText className="w-4 h-4 mb-0.5" />
                  <span className="text-[10px]">Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Searched Ticket Modal */}
      {searchedTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">Ticket Details</h2>
              <button onClick={() => setSearchedTicket(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center bg-slate-100 p-3 rounded-xl">
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase">Barcode / Ticket No.</p>
                  <p className="font-mono text-lg font-bold text-slate-900">{searchedTicket.barcode}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 font-bold uppercase">Status</p>
                  <p className="font-bold text-brand-600 capitalize">{searchedTicket.current_status.replace('_', ' ')}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase">Customer</p>
                  <p className="font-medium text-slate-900">{searchedTicket.customer_name}</p>
                  <p className="text-sm text-slate-600">{searchedTicket.customer_phone}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase">Device</p>
                  <p className="font-medium text-slate-900">{searchedTicket.device_brand} {searchedTicket.device_model}</p>
                  <p className="text-sm text-slate-600">IMEI: {searchedTicket.imei_serial || 'N/A'}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 font-bold uppercase mb-1">Reported Fault</p>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-sm text-slate-700">
                  {searchedTicket.reported_fault}
                </div>
              </div>

              {searchedTicket.intake_checklist && (
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase mb-1">Checklist</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className={searchedTicket.intake_checklist.cracked_screen ? 'text-red-600' : 'text-slate-400'}>• Cracked Screen</span>
                    <span className={searchedTicket.intake_checklist.face_id_works ? 'text-emerald-600' : 'text-red-600'}>• Face ID: {searchedTicket.intake_checklist.face_id_works ? 'Works' : 'Broken'}</span>
                    <span className={searchedTicket.intake_checklist.fingerprint_works ? 'text-emerald-600' : 'text-red-600'}>• Fingerprint: {searchedTicket.intake_checklist.fingerprint_works ? 'Works' : 'Broken'}</span>
                    <span className={searchedTicket.intake_checklist.missing_buttons ? 'text-red-600' : 'text-slate-400'}>• Missing Buttons</span>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={() => setSearchedTicket(null)} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg font-medium">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Customer Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-900">New Customer</h2>
              <button onClick={() => setShowCustomerModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required autoFocus value={newCustomer.full_name} onChange={e => setNewCustomer({...newCustomer, full_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-brand-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                <input required value={newCustomer.phone} onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-brand-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email (Optional)</label>
                <input type="email" value={newCustomer.email} onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-brand-500 outline-none" />
              </div>
              <button type="submit" className="w-full bg-brand-600 text-white py-2 rounded-lg font-medium">Create Customer</button>
            </form>
          </div>
        </div>
      )}

      {/* Ready Cost Modal */}
      {readyCostModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-900">Final Repair Cost</h2>
              <button onClick={() => setReadyCostModal(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleReadyCostSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Total Cost (DA)</label>
                <input required type="number" autoFocus value={repairCost} onChange={e => setRepairCost(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-brand-500 outline-none text-lg font-bold" />
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg font-medium transition-colors">Mark as Ready</button>
            </form>
          </div>
        </div>
      )}

      {/* Collection Confirmation Modal */}
      {collectedModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-900">Confirm Collection</h2>
              <button onClick={() => setCollectedModal(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleCollectedSubmit} className="p-4 space-y-4">
              <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-lg text-center">
                <p className="text-sm font-medium mb-1">Amount to be paid:</p>
                <p className="text-3xl font-bold">{collectedModal.ticket.actual_service_fee || 0} DA</p>
              </div>
              <p className="text-xs text-slate-500 text-center">By confirming, you verify that the customer has paid this amount.</p>
              <button type="submit" className="w-full bg-slate-800 hover:bg-slate-900 text-white py-2.5 rounded-lg font-medium transition-colors">Confirm Payment & Collect</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Kanban Components
function KanbanColumn({ status, tickets, onPrintLabel, onPrintReceipt, onCardClick }: any) {
  const { t } = useTranslation();
  const { setNodeRef } = useDroppable({
    id: status,
  });

  return (
    <div className="flex flex-col min-h-[350px] bg-surface-container/20 border border-outline-variant/30 rounded-xl overflow-hidden shadow-sm">
      <div className="px-3 py-3 border-b border-outline-variant/30 bg-surface-container-low shrink-0">
        <h3 className="font-headline-md text-[13px] font-bold text-on-surface flex items-center justify-between uppercase tracking-wider">
          {t(`repairs.statuses.${status}`)}
          <span className="bg-surface-variant text-on-surface-variant px-2 py-0.5 rounded-full font-label-sm text-[10px]">
            {tickets.length}
          </span>
        </h3>
      </div>
      
      <div 
        ref={setNodeRef} 
        className="flex flex-col gap-2 p-2 custom-scrollbar overflow-y-auto max-h-[65vh]"
      >
        {tickets.map((ticket: any) => (
          <KanbanCard 
            key={ticket.id} 
            ticket={ticket} 
            status={status} 
            onPrintLabel={onPrintLabel} 
            onPrintReceipt={onPrintReceipt} 
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </div>
  );
}

function KanbanCard({ ticket, status, onPrintLabel, onPrintReceipt, isOverlay, onCardClick }: any) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
    data: ticket,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  // Derive an accent color based on status
  const getStatusStripe = () => {
    switch(status) {
      case 'received': return 'bg-secondary-container';
      case 'diagnosed': return 'bg-blue-500';
      case 'awaiting_parts': return 'bg-amber-500';
      case 'in_progress': return 'bg-purple-500';
      case 'testing': return 'bg-indigo-500';
      case 'ready': return 'bg-emerald-500';
      default: return 'bg-outline-variant';
    }
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      {...attributes}
      onPointerDown={() => {
        // Only trigger click if we aren't dragging, letting pointerdown pass to listeners if it's the grip handle
      }}
      onClick={() => {
        if (!isDragging && onCardClick) {
          onCardClick(ticket);
        }
      }}
      className={clsx(
        "bg-surface-container-lowest border border-outline-variant rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group cursor-pointer",
        (isDragging && !isOverlay) && "opacity-50",
        isOverlay && "shadow-2xl ring-2 ring-primary scale-105 cursor-grabbing opacity-100 z-[999]"
      )}
    >
      <div className={clsx("absolute left-0 top-0 bottom-0 w-[4px]", getStatusStripe())}></div>
      
      <div className="flex justify-between items-start mb-2 pl-2">
        <span className="font-label-sm text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">#{ticket.ticket_number}</span>
        <div {...listeners} className="cursor-grab hover:bg-surface-container p-1 rounded transition-colors text-on-surface-variant">
          <GripVertical className="w-4 h-4" />
        </div>
      </div>
      
      <h4 className="font-headline-sm text-sm font-bold text-on-surface flex items-center pl-2 mb-1">
        <Smartphone className="w-4 h-4 mr-2 text-primary" />
        {ticket.device_brand} {ticket.device_model}
      </h4>
      <p className="font-body-sm text-xs text-on-surface-variant line-clamp-2 pl-2 mb-3 pointer-events-none">{ticket.reported_fault}</p>
      
      <div className="pt-3 border-t border-outline-variant/50 pl-2">
        <div className="flex justify-between items-center text-[11px] text-on-surface-variant mb-3 pointer-events-none font-medium">
          <span>{ticket.customer_name}</span>
          <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
        </div>
        
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onPrintLabel(ticket.id)}
              title="Print Phone Sticker Label"
              className="flex-1 flex items-center justify-center gap-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant text-[10px] font-bold py-1.5 rounded transition-colors cursor-pointer border border-outline-variant"
            >
              <Tag className="w-3 h-3" /> Sticker
            </button>
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onPrintReceipt(ticket.id)}
              title="Print Client Deposit Receipt"
              className="flex-1 flex items-center justify-center gap-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant text-[10px] font-bold py-1.5 rounded transition-colors cursor-pointer border border-outline-variant"
            >
              <FileText className="w-3 h-3" /> Receipt
            </button>
          </div>
          {status === 'ready' && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={async () => {
                if(confirm('Mark as Collected / Withdrawn? This will archive the ticket.')) {
                  try {
                    await api.put(`/repairs/${ticket.id}/status`, { new_status: 'collected' });
                    window.location.reload();
                  } catch (err) {
                    alert('Failed to archive ticket');
                  }
                }
              }}
              className="w-full flex items-center justify-center bg-primary text-on-primary hover:bg-surface-tint text-[11px] font-bold py-1.5 rounded transition-colors cursor-pointer"
            >
              Mark Collected
            </button>
          )}
          {status !== 'ready' && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={async () => {
                if(confirm('Mark as Unrepairable? This will archive the ticket.')) {
                  try {
                    await api.put(`/repairs/${ticket.id}/status`, { new_status: 'unrepairable' });
                    window.location.reload();
                  } catch (err) {
                    alert('Failed to archive ticket');
                  }
                }
              }}
              className="w-full flex items-center justify-center bg-error-container text-error hover:bg-error hover:text-on-error text-[11px] font-bold py-1.5 rounded transition-colors cursor-pointer"
            >
              Unrepairable
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
