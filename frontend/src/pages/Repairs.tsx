import React, { useState, useEffect } from 'react';
import { api, openPdfInline } from '../lib/api';
import { Plus, Smartphone, Printer, FileText, Tag } from 'lucide-react';
import clsx from 'clsx';

const STATUSES = ['received', 'diagnosed', 'awaiting_parts', 'in_progress', 'testing', 'ready', 'collected', 'unrepairable'];

const STATUS_COLORS: Record<string, string> = {
  received: 'bg-slate-100 text-slate-700 border-slate-200',
  diagnosed: 'bg-blue-50 text-blue-700 border-blue-200',
  awaiting_parts: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
  testing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  collected: 'bg-slate-800 text-white border-slate-700',
  unrepairable: 'bg-red-50 text-red-700 border-red-200',
};

export default function Repairs() {
  const [board, setBoard] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);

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
  });

  const [newTicket, setNewTicket] = useState<any | null>(null);
  const [showPrintDialog, setShowPrintDialog] = useState(false);

  const handlePrintLabel = async (ticketId: number) => {
    await openPdfInline(`/repairs/${ticketId}/label/pdf`);
  };

  const handlePrintReceipt = async (ticketId: number) => {
    await openPdfInline(`/repairs/${ticketId}/receipt/pdf`);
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

  useEffect(() => {
    fetchKanban();
    fetchCustomers();
  }, []);

  const handleStatusChange = async (ticketId: number, newStatus: string) => {
    try {
      await api.put(`/repairs/${ticketId}/status`, { new_status: newStatus });
      fetchKanban();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/repairs', formData);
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
      });
    } catch (err) {
      alert('Failed to create ticket');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Repair Tickets</h1>
          <p className="text-slate-500 text-sm">Kanban Board tracking</p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg flex items-center shadow-sm"
        >
          <Plus className="w-4 h-4 mr-2" /> New Ticket
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex h-full space-x-4 min-w-max">
            {STATUSES.map(status => (
              <div key={status} className="w-80 bg-slate-100 rounded-2xl flex flex-col border border-slate-200">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50 rounded-t-2xl">
                  <h3 className="font-bold text-slate-700 capitalize">{status.replace('_', ' ')}</h3>
                  <span className="bg-slate-200 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">
                    {board[status]?.length || 0}
                  </span>
                </div>
                
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {(board[status] || []).map(ticket => (
                    <div key={ticket.id} className={clsx("bg-white p-4 rounded-xl shadow-sm border transition-all hover:shadow-md", STATUS_COLORS[status])}>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-slate-400">#{ticket.ticket_number}</span>
                        <select 
                          value={ticket.current_status}
                          onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                          className="text-xs bg-transparent border-none outline-none cursor-pointer hover:bg-slate-100 rounded opacity-50 hover:opacity-100"
                        >
                          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                        </select>
                      </div>
                      <h4 className="font-bold text-slate-900 flex items-center">
                        <Smartphone className="w-4 h-4 mr-2 text-slate-400" />
                        {ticket.device_brand} {ticket.device_model}
                      </h4>
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2">{ticket.reported_fault}</p>
                      
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <div className="flex justify-between items-center text-xs text-slate-500 mb-3">
                          <span className="font-medium text-slate-700">{ticket.customer_name}</span>
                          <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handlePrintLabel(ticket.id)}
                            title="Print Phone Sticker Label"
                            className="flex-1 flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-semibold py-1.5 rounded-lg transition-colors"
                          >
                            <Tag className="w-3 h-3" /> Sticker
                          </button>
                          <button
                            onClick={() => handlePrintReceipt(ticket.id)}
                            title="Print Client Deposit Receipt"
                            className="flex-1 flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-semibold py-1.5 rounded-lg transition-colors"
                          >
                            <FileText className="w-3 h-3" /> Receipt
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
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
                  <p className="text-xs text-brand-600 mt-1 cursor-pointer hover:underline">+ Or go to Customers to add new</p>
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

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Reported Fault</label>
                  <textarea required value={formData.reported_fault} onChange={e => setFormData({...formData, reported_fault: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={3} placeholder="Customer says..." />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Intake Condition Notes</label>
                  <textarea value={formData.intake_condition_notes} onChange={e => setFormData({...formData, intake_condition_notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={2} placeholder="Cracked screen, dent on bottom left..." />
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
    </div>
  );
}
