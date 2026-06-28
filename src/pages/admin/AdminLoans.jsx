import { useEffect, useState } from 'react'
import { collection, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase/config'
import AdminLayout from '../../components/AdminLayout'
import Modal from '../../components/Modal'

export default function AdminLoans() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)
  const [delModal, setDelModal] = useState({ open: false, req: null })
  const [saving, setSaving]     = useState(false)

  const load = async () => {
    setLoading(true)
    const snap = await getDocs(query(collection(db, 'loanRequests'), orderBy('submittedAt', 'desc')))
    setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async () => {
    if (!delModal.req) return
    setSaving(true)
    try {
      await deleteDoc(doc(db, 'loanRequests', delModal.req.id))
      setDelModal({ open: false, req: null })
      await load()
    } finally { setSaving(false) }
  }

  const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`

  return (
    <AdminLayout title="Loan Requests">
      <div className="space-y-6">
        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-700">All Loan Requests</h2>
            <span className="badge-orange">{requests.length} pending</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1E3A5F]" />
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm">No loan requests yet.</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {requests.map(r => (
                <div key={r.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-gray-50">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-700 font-semibold text-sm flex-shrink-0">
                      {r.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{r.name}</p>
                      <p className="text-sm text-gray-500 mt-0.5">{r.reason}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="badge-orange">{fmt(r.loanAmount)}</span>
                        <span className="text-xs text-gray-400">
                          {r.submittedAt?.toDate ? r.submittedAt.toDate().toLocaleDateString('en-PK', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          }) : 'Recently'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setDelModal({ open: true, req: r })}
                    className="btn-danger text-xs px-3 py-1.5 flex-shrink-0">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={delModal.open} onClose={() => setDelModal({ open: false, req: null })}
        title="Delete Loan Request" size="sm">
        <p className="text-sm text-gray-600 mb-4">
          Delete loan request from <strong>{delModal.req?.name}</strong> for{' '}
          <strong>{fmt(delModal.req?.loanAmount)}</strong>?
        </p>
        <div className="flex gap-3">
          <button onClick={handleDelete} disabled={saving} className="btn-danger flex-1">
            {saving ? 'Deleting...' : 'Delete'}
          </button>
          <button onClick={() => setDelModal({ open: false, req: null })} className="btn-outline flex-1">Cancel</button>
        </div>
      </Modal>
    </AdminLayout>
  )
}
