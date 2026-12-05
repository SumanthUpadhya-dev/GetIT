import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import {
  createStaffTask,
  listStaffMembers,
  listStaffTasks,
  updateStaffTaskStatus
} from '../../services/staffService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function AdminTasksPage() {
  const { profile } = useAuth();
  const { pushToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'medium',
    due_at: ''
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, s] = await Promise.all([listStaffTasks(), listStaffMembers()]);
      setTasks(t);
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

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.assigned_to) return;
    setSaving(true);
    try {
      await createStaffTask({
        title: form.title.trim(),
        description: form.description.trim() || null,
        assigned_to: form.assigned_to,
        created_by: profile?.id || null,
        priority: form.priority,
        due_at: form.due_at ? `${form.due_at}T18:00:00Z` : null,
        status: 'assigned'
      });
      pushToast({ type: 'success', title: 'Task assigned' });
      setModalOpen(false);
      setForm({ title: '', description: '', assigned_to: '', priority: 'medium', due_at: '' });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Task error', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Task',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.title}</p>
          {row.description && <p className="text-xs text-stone-500">{row.description}</p>}
        </div>
      )
    },
    {
      key: 'assignee',
      header: 'Assigned To',
      render: (row) => (
        <span className="text-xs font-semibold text-ink">
          {row.assignee?.full_name || row.assignee?.email || '—'}
        </span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <StatusBadge status={row.priority === 'urgent' ? 'cancelled' : row.priority === 'high' ? 'pending' : 'draft'} label={row.priority} />
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status === 'completed' ? 'active' : row.status === 'escalated' ? 'rejected' : 'pending'} label={row.status} />
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (row) => <span className="text-xs text-stone-500">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        row.status !== 'cancelled' && row.status !== 'completed' ? (
          <button
            type="button"
            onClick={async () => {
              await updateStaffTaskStatus({ taskId: row.id, status: 'cancelled', completionNote: 'Cancelled by Admin' });
              load();
            }}
            className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            Cancel
          </button>
        ) : (
          <span className="text-xs text-stone-500">—</span>
        )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Staff Tasks & Assignments"
        description="Assign operational work items to active staff members and review completion notes."
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({ ...f, assigned_to: staff[0]?.id || '' }));
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Assign Task
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={tasks}
        loading={loading}
        error={error}
        emptyIcon={ClipboardList}
        emptyTitle="No Staff Tasks Yet"
        emptyDescription="Create and assign operational tasks for your staff workspace."
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign Staff Task" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField id="t-title" label="Task Title" required>
            <input id="t-title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Verify Nike Pegasus stock count" className={inputClassName} />
          </FormField>
          <FormField id="t-desc" label="Instructions">
            <textarea id="t-desc" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputClassName} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="t-staff" label="Assign To" required>
              <select id="t-staff" required value={form.assigned_to} onChange={(e) => setForm((f) => ({ ...f, assigned_to: e.target.value }))} className={inputClassName}>
                <option value="">Select Staff</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name || s.email} ({s.account_type})</option>
                ))}
              </select>
            </FormField>
            <FormField id="t-prio" label="Priority">
              <select id="t-prio" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className={inputClassName}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
          </div>
          <FormField id="t-due" label="Due Date (Optional)">
            <input id="t-due" type="date" value={form.due_at} onChange={(e) => setForm((f) => ({ ...f, due_at: e.target.value }))} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">Assign</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
