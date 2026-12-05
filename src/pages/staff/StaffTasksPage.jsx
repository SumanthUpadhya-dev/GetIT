import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { listStaffTasks, updateStaffTaskStatus } from '../../services/staffService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function StaffTasksPage() {
  const { profile, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canUpdate = hasPermission('tasks.update_assigned');

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTask, setActiveTask] = useState(null);
  const [nextStatus, setNextStatus] = useState('in_progress');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError(null);
    try {
      setTasks(await listStaffTasks({ assignedTo: profile.id }));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!activeTask) return;
    setSaving(true);
    try {
      await updateStaffTaskStatus({
        taskId: activeTask.id,
        status: nextStatus,
        completionNote: note
      });
      pushToast({ type: 'success', title: 'Task updated' });
      setActiveTask(null);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Assigned Tasks"
        description="Accept, progress, complete, or escalate tasks assigned to your account."
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No Tasks Assigned"
          description="Operational tasks assigned to you by an administrator will appear here."
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-ink">{task.title}</h2>
                  <StatusBadge status={task.priority === 'urgent' ? 'cancelled' : 'pending'} label={task.priority} />
                  <StatusBadge status={task.status === 'completed' ? 'active' : task.status === 'escalated' ? 'rejected' : 'draft'} label={task.status} />
                </div>
                {task.description && <p className="mt-1 text-sm text-stone-700">{task.description}</p>}
                <p className="mt-1.5 text-xs text-stone-500">
                  Assigned {formatDateTime(task.created_at)}
                  {task.due_at ? ` • Due ${formatDateTime(task.due_at)}` : ''}
                </p>
                {task.completion_note && (
                  <p className="mt-1 text-xs font-semibold text-ink-soft">Note: {task.completion_note}</p>
                )}
              </div>

              {canUpdate && !['completed', 'cancelled'].includes(task.status) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTask(task);
                    setNextStatus(task.status === 'assigned' ? 'in_progress' : 'completed');
                    setNote(task.completion_note || '');
                  }}
                  className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-white"
                >
                  Update Progress
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(activeTask)} onClose={() => setActiveTask(null)} title={`Update Task: ${activeTask?.title || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleUpdate} className="space-y-4">
          <FormField id="st-tsk-stat" label="New Status">
            <select id="st-tsk-stat" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className={inputClassName}>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="escalated">Escalated to Admin</option>
            </select>
          </FormField>
          <FormField id="st-tsk-note" label="Progress / Completion Note">
            <textarea id="st-tsk-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputClassName} />
          </FormField>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setActiveTask(null)} className="rounded-xl border border-line px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
