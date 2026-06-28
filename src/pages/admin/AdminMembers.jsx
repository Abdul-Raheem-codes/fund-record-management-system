import { useEffect, useState } from 'react'
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc,
  doc, serverTimestamp, query, orderBy
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import AdminLayout from '../../components/AdminLayout'
import Modal from '../../components/Modal'

export default function AdminMembers() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, mode: 'add', member: null })
  const [form, setForm] = useState({ name: '', phone: '', joinDate: '' })
  const [saving, setSaving] = useState(false)
  const [deleteModal, setDeleteModal] = useState({ open: false, member: null })
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    const q = query(collection(db, 'members'), orderBy('createdAt', 'asc'))
    const snap = await getDocs(q)
    setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const EMPTY = { name: '', phone: '', joinDate: '' }

  const openAdd = () => {
    setForm(EMPTY)
    setModal({ open: true, mode: 'add', member: null })
  }
  const openEdit = (m) => {
    setForm({ name: m.name, phone: m.phone || '', joinDate: m.joinDate || '' })
    setModal({ open: true, mode: 'edit', member: m })
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      const data = {
        name:     form.name.trim(),
        phone:    form.phone.trim(),
        joinDate: form.joinDate,
      }
      if (modal.mode === 'add') {
        await addDoc(collection(db, 'members'), { ...data, createdAt: serverTimestamp() })
      } else {
        await updateDoc(doc(db, 'members', modal.member.id), data)
      }
      setModal({ open: false, mode: 'add', member: null })
      await load()
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteModal.member) return
    setSaving(true)
    try {
      await deleteDoc(doc(db, 'members', deleteModal.member.id))
      setDeleteModal({ open: false, member: null })
      await load()
    } finally { setSaving(false) }
  }

  const filtered = members.filter(m => m.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <AdminLayout title="Member Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <input className="input max-w-xs" placeholder="Search members..."
            value={search} onChange={e => setSearch(e.target.value)} />
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Member
          </button>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-700">All Members</h2>
            <span className="badge-blue">{members.length} total</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1E3A5F]" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm">
              {search ? 'No members match your search' : 'No members yet. Add your first member!'}
            </div>
          ) : (
            <div className="overflow-x-auto"><table className="w-full min-w-[500px]">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['#', 'Name', 'Phone', 'Join Date', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((m, i) => (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-400">{i + 1}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-[#1E3A5F] rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-800">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{m.phone || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{m.joinDate || '—'}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(m)} className="text-xs btn-outline px-3 py-1.5">Edit</button>
                        <button onClick={() => setDeleteModal({ open: true, member: m })} className="text-xs btn-danger px-3 py-1.5">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modal.open} onClose={() => setModal(p => ({ ...p, open: false }))}
        title={modal.mode === 'add' ? 'Add New Member' : 'Edit Member'}>
        <div className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" placeholder="Enter full name"
              value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <label className="label">Phone Number</label>
            <input className="input" placeholder="e.g. 03001234567" type="tel"
              value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
          </div>
          <div>
            <label className="label">Fund Join Date</label>
            <input className="input" type="date"
              value={form.joinDate} onChange={e => setForm(p => ({ ...p, joinDate: e.target.value }))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} disabled={saving || !form.name.trim()} className="btn-primary flex-1">
              {saving ? 'Saving...' : modal.mode === 'add' ? 'Add Member' : 'Save Changes'}
            </button>
            <button onClick={() => setModal(p => ({ ...p, open: false }))} className="btn-outline flex-1">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal open={deleteModal.open} onClose={() => setDeleteModal({ open: false, member: null })}
        title="Delete Member" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm text-red-700">
              Delete <strong>{deleteModal.member?.name}</strong>? This cannot be undone.
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={handleDelete} disabled={saving} className="btn-danger flex-1">
              {saving ? 'Deleting...' : 'Delete'}
            </button>
            <button onClick={() => setDeleteModal({ open: false, member: null })} className="btn-outline flex-1">Cancel</button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  )
}