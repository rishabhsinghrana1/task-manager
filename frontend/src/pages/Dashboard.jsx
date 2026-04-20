import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { format } from 'date-fns';

const STATUS = { ALL: '', PENDING: 'Pending', COMPLETED: 'Completed' };
const emptyForm = { title: '', description: '', status: 'Pending', due_date: '' };

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [filter, setFilter] = useState(STATUS.ALL);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, per_page: 8 };
      if (filter) params.status = filter;
      const { data } = await api.get('/tasks/', { params });
      setTasks(data.tasks);
      setPagination({ page: data.page, total_pages: data.total_pages, total: data.total });
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchTasks(1); }, [fetchTasks]);

  const openCreate = () => { setEditTask(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (task) => {
    setEditTask(task);
    setForm({ title: task.title, description: task.description || '', status: task.status, due_date: task.due_date ? task.due_date.slice(0, 10) : '' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = { ...form, due_date: form.due_date ? new Date(form.due_date).toISOString() : null };
    try {
      if (editTask) {
        await api.put(`/tasks/${editTask.id}`, payload);
        toast.success('Task updated!');
      } else {
        await api.post('/tasks/', payload);
        toast.success('Task created!');
      }
      setShowModal(false);
      fetchTasks(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (task) => {
    const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
    try {
      await api.put(`/tasks/${task.id}`, { status: newStatus });
      toast.success(`Marked as ${newStatus}`);
      fetchTasks(pagination.page);
    } catch { toast.error('Failed to update status'); }
  };

  const deleteTask = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted');
      fetchTasks(pagination.page);
    } catch { toast.error('Failed to delete task'); }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  return (
    <div style={s.page}>
      <nav style={s.nav}>
        <span style={s.logo}>TaskFlow</span>
        <div style={s.navRight}>
          <span style={s.navUser}>👤 {user.name}</span>
          <button onClick={logout} style={s.logoutBtn}>Logout</button>
        </div>
      </nav>

      <div style={s.container}>
        <div style={s.header}>
          <div>
            <h1 style={s.heading}>My Tasks</h1>
            <p style={s.subheading}>{pagination.total} task{pagination.total !== 1 ? 's' : ''} total</p>
          </div>
          <button onClick={openCreate} style={s.addBtn}>+ New Task</button>
        </div>

        <div style={s.tabs}>
          {Object.entries(STATUS).map(([key, val]) => (
            <button key={key} onClick={() => setFilter(val)}
              style={{ ...s.tab, ...(filter === val ? s.tabActive : {}) }}>
              {key === 'ALL' ? 'All' : val}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={s.empty}>Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div style={s.empty}>
            <div style={s.emptyIcon}>📋</div>
            <p>No tasks yet. Create your first task!</p>
          </div>
        ) : (
          <div style={s.grid}>
            {tasks.map(task => (
              <div key={task.id} style={s.card}>
                <div style={s.cardTop}>
                  <span style={{ ...s.badge, ...(task.status === 'Completed' ? s.badgeDone : s.badgePending) }}>
                    {task.status}
                  </span>
                  <span style={s.cardDate}>
                    {task.due_date ? `Due ${format(new Date(task.due_date), 'MMM d')}` : 'No due date'}
                  </span>
                </div>
                <h3 style={{ ...s.cardTitle, textDecoration: task.status === 'Completed' ? 'line-through' : 'none', opacity: task.status === 'Completed' ? 0.5 : 1 }}>
                  {task.title}
                </h3>
                {task.description && <p style={s.cardDesc}>{task.description}</p>}
                <div style={s.cardFooter}>
                  <button onClick={() => toggleStatus(task)} style={s.toggleBtn}>
                    {task.status === 'Pending' ? '✓ Complete' : '↩ Reopen'}
                  </button>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => openEdit(task)} style={s.editBtn}>Edit</button>
                    <button onClick={() => deleteTask(task.id)} style={s.deleteBtn}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination.total_pages > 1 && (
          <div style={s.pagination}>
            <button onClick={() => fetchTasks(pagination.page - 1)} disabled={pagination.page === 1} style={s.pageBtn}>← Prev</button>
            <span style={s.pageInfo}>Page {pagination.page} of {pagination.total_pages}</span>
            <button onClick={() => fetchTasks(pagination.page + 1)} disabled={pagination.page === pagination.total_pages} style={s.pageBtn}>Next →</button>
          </div>
        )}
      </div>

      {showModal && (
        <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h2 style={s.modalTitle}>{editTask ? 'Edit Task' : 'New Task'}</h2>
              <button onClick={() => setShowModal(false)} style={s.closeBtn}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={s.modalForm}>
              <div style={s.field}>
                <label style={s.label}>Title *</label>
                <input required value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  style={s.input} placeholder="Task title" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Description</label>
                <textarea value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  style={{ ...s.input, minHeight: '80px', resize: 'vertical' }}
                  placeholder="Optional description..." />
              </div>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ ...s.field, flex: 1 }}>
                  <label style={s.label}>Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={s.input}>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div style={{ ...s.field, flex: 1 }}>
                  <label style={s.label}>Due Date</label>
                  <input type="date" value={form.due_date}
                    onChange={e => setForm({ ...form, due_date: e.target.value })} style={s.input} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={submitting} style={s.submitBtn}>
                  {submitting ? 'Saving...' : editTask ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: 'var(--bg)' },
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', position: 'sticky', top: 0, zIndex: 10 },
  logo: { fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '20px', color: 'var(--accent)' },
  navRight: { display: 'flex', alignItems: 'center', gap: '16px' },
  navUser: { color: 'var(--text-muted)', fontSize: '14px' },
  logoutBtn: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '8px', padding: '6px 14px', fontSize: '13px' },
  container: { maxWidth: '1100px', margin: '0 auto', padding: '40px 24px' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' },
  heading: { fontSize: '32px', fontWeight: 800, color: 'var(--text)' },
  subheading: { color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' },
  addBtn: { background: 'var(--accent)', color: '#000', border: 'none', borderRadius: '10px', padding: '12px 24px', fontSize: '14px', fontWeight: 700, fontFamily: 'Syne, sans-serif', whiteSpace: 'nowrap' },
  tabs: { display: 'flex', gap: '8px', marginBottom: '28px' },
  tab: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '8px', padding: '8px 20px', fontSize: '14px' },
  tabActive: { background: 'var(--accent-dim)', borderColor: 'var(--accent)', color: 'var(--accent)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' },
  card: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' },
  cardTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  badge: { fontSize: '11px', fontWeight: 700, borderRadius: '6px', padding: '3px 10px', textTransform: 'uppercase', letterSpacing: '0.5px' },
  badgePending: { background: 'rgba(255,200,0,0.15)', color: '#ffc800' },
  badgeDone: { background: 'rgba(0,230,118,0.15)', color: 'var(--green)' },
  cardDate: { fontSize: '12px', color: 'var(--text-muted)' },
  cardTitle: { fontSize: '16px', fontWeight: 600, color: 'var(--text)', lineHeight: 1.4 },
  cardDesc: { fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 },
  cardFooter: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' },
  toggleBtn: { background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '8px', padding: '6px 12px', fontSize: '12px' },
  editBtn: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '8px', padding: '6px 12px', fontSize: '12px' },
  deleteBtn: { background: 'rgba(255,77,77,0.1)', border: '1px solid rgba(255,77,77,0.3)', color: 'var(--red)', borderRadius: '8px', padding: '6px 12px', fontSize: '12px' },
  empty: { textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' },
  emptyIcon: { fontSize: '48px', marginBottom: '16px' },
  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '40px' },
  pageBtn: { background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '8px', padding: '8px 20px', fontSize: '14px' },
  pageInfo: { color: 'var(--text-muted)', fontSize: '14px' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
  modal: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '480px' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' },
  modalTitle: { fontSize: '20px', fontWeight: 700 },
  closeBtn: { background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '18px' },
  modalForm: { display: 'flex', flexDirection: 'column', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: '10px', padding: '10px 14px', color: 'var(--text)', fontSize: '14px', outline: 'none' },
  cancelBtn: { flex: 1, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '10px', padding: '12px', fontSize: '14px' },
  submitBtn: { flex: 2, background: 'var(--accent)', color: '#000', border: 'none', borderRadius: '10px', padding: '12px', fontSize: '14px', fontWeight: 700, fontFamily: 'Syne, sans-serif' },
};