import { useCallback, useEffect, useState } from 'react';
import { LifeBuoy, MessageSquare } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import {
  getSupportTicketMessages,
  listStaffMembers,
  listSupportTickets,
  replySupportTicket
} from '../../services/staffService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

export function AdminSupportPage() {
  const { pushToast } = useToast();
  const [tickets, setTickets] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [assignTo, setAssignTo] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, s] = await Promise.all([listSupportTickets(), listStaffMembers()]);
      setTickets(t);
      setStaff(s.filter((m) => m.is_active));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openTicket = async (t) => {
    setSelected(t);
    setNewStatus(t.status);
    setAssignTo(t.assigned_to || '');
    setReplyText('');
    setIsInternal(false);
    try {
      setMessages(await getSupportTicketMessages(t.id));
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSaving(true);
    try {
      await replySupportTicket({
        ticketId: selected.id,
        message: replyText,
        isInternalNote: isInternal,
        newStatus: newStatus || null,
        assignTo: assignTo || null
      });
      pushToast({ type: 'success', title: 'Ticket updated' });
      await load();
      await openTicket({ ...selected, status: newStatus, assigned_to: assignTo || selected.assigned_to });
    } catch (err) {
      pushToast({ type: 'error', title: 'Reply failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'ticket_number',
      header: 'Ticket',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.ticket_number}</p>
          <p className="text-xs text-stone-500">{row.subject}</p>
        </div>
      )
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => <span className="text-xs">{row.customer?.full_name || row.customer?.email || '—'}</span>
    },
    {
      key: 'assignee',
      header: 'Assigned Staff',
      render: (row) => <span className="text-xs font-semibold">{row.assignee?.full_name || row.assignee?.email || 'Unassigned'}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status === 'resolved' || row.status === 'closed' ? 'active' : 'pending'} label={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openTicket(row)}
          className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-sand-50"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Open
        </button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Customer Support Tickets"
        description="Assign tickets to support staff, add internal notes, and update ticket resolutions."
      />
      <DataTable
        columns={columns}
        rows={tickets}
        loading={loading}
        error={error}
        emptyIcon={LifeBuoy}
        emptyTitle="No Support Tickets"
        emptyDescription="Customer support cases and escalations will appear here."
      />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `${selected.ticket_number} — ${selected.subject}` : ''} maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-5">
            <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-line bg-paper p-3 text-xs">
              {messages.length === 0 ? (
                <p className="text-stone-500">No messages recorded yet.</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`rounded-xl p-3 ${m.is_internal_note ? 'border border-warning/30 bg-warning-soft' : 'border border-line bg-white'}`}>
                    <p className="font-bold text-ink">
                      {m.sender?.full_name || m.sender?.email || m.sender_role}
                      {m.is_internal_note && ' (Internal Note)'}
                      <span className="ml-2 font-normal text-stone-500">{formatDateTime(m.created_at)}</span>
                    </p>
                    <p className="mt-1 text-ink-soft">{m.message}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleReply} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="sup-assign" label="Assign To">
                  <select id="sup-assign" value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className={inputClassName}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.full_name || s.email}</option>
                    ))}
                  </select>
                </FormField>
                <FormField id="sup-stat" label="Ticket Status">
                  <select id="sup-stat" value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className={inputClassName}>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="awaiting_customer">Awaiting Customer</option>
                    <option value="escalated">Escalated</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </FormField>
              </div>
              <FormField id="sup-msg" label="Reply / Internal Note" required>
                <textarea id="sup-msg" required rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} className={inputClassName} />
              </FormField>
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                Internal staff note (hidden from customer)
              </label>
              <div className="flex justify-end">
                <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white">
                  {saving ? 'Sending...' : 'Save Reply'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
