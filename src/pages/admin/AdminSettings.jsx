import { useEffect, useState } from 'react'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db, auth } from '../../firebase/config'
import {
  updatePassword,
  updateEmail,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth'
import AdminLayout from '../../components/AdminLayout'

function SettingSection({ title, children }) {
  return (
    <div className="card space-y-4">
      <h2 className="font-semibold text-gray-700 pb-3 border-b border-gray-100">{title}</h2>
      {children}
    </div>
  )
}

export default function AdminSettings() {
  const [fundAmount, setFundAmount] = useState(2500)
  const [loading, setLoading]       = useState(true)
  const [saving, setSaving]         = useState(null)
  const [toast, setToast]           = useState({ msg: '', type: 'success' })
  const [showPw, setShowPw]         = useState({})

  // Admin credentials form
  const [adminForm, setAdminForm] = useState({
    currentPassword: '', newEmail: '', newPassword: ''
  })

  // User credentials form
  const [userForm, setUserForm] = useState({
    adminPassword: '', newUserEmail: '', newUserPassword: ''
  })

  useEffect(() => {
    getDoc(doc(db, 'settings', 'main')).then(snap => {
      if (snap.exists()) setFundAmount(snap.data().regularFundAmount || 2500)
      setLoading(false)
    })
  }, [])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3000)
  }

  // ── Save Fund Amount ─────────────────────────────────────────────
  const saveFundAmount = async () => {
    setSaving('fund')
    try {
      await updateDoc(doc(db, 'settings', 'main'), {
        regularFundAmount: Number(fundAmount)
      })
      showToast('Fund amount updated successfully!')
    } catch {
      showToast('Error saving. Please try again.', 'error')
    } finally { setSaving(null) }
  }

  // ── Update Admin Credentials ─────────────────────────────────────
  const saveAdminCredentials = async () => {
    if (!adminForm.currentPassword) {
      showToast('Enter your current password first!', 'error')
      return
    }
    setSaving('admin')
    try {
      const user = auth.currentUser
      // Re-authenticate first
      const credential = EmailAuthProvider.credential(user.email, adminForm.currentPassword)
      await reauthenticateWithCredential(user, credential)

      // Update email if changed
      if (adminForm.newEmail && adminForm.newEmail !== user.email) {
        await updateEmail(user, adminForm.newEmail)
      }
      // Update password if provided
      if (adminForm.newPassword) {
        await updatePassword(user, adminForm.newPassword)
      }

      setAdminForm({ currentPassword: '', newEmail: '', newPassword: '' })
      showToast('Admin credentials updated!')
    } catch (e) {
      if (e.code === 'auth/wrong-password') {
        showToast('Current password is wrong!', 'error')
      } else {
        showToast('Error: ' + e.message, 'error')
      }
    } finally { setSaving(null) }
  }

  // ── Update User Credentials (stored in Firestore) ────────────────
  const saveUserCredentials = async () => {
    if (!userForm.newUserEmail && !userForm.newUserPassword) {
      showToast('Enter new email or password!', 'error')
      return
    }
    setSaving('user')
    try {
      const updates = {}
      if (userForm.newUserEmail)    updates.userEmail    = userForm.newUserEmail
      if (userForm.newUserPassword) updates.userPassword = userForm.newUserPassword
      await updateDoc(doc(db, 'settings', 'main'), updates)
      setUserForm({ adminPassword: '', newUserEmail: '', newUserPassword: '' })
      showToast('User credentials updated!')
    } catch {
      showToast('Error saving. Please try again.', 'error')
    } finally { setSaving(null) }
  }

  if (loading) return (
    <AdminLayout title="Settings">
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
      </div>
    </AdminLayout>
  )

  return (
    <AdminLayout title="Settings">

      {/* Toast */}
      {toast.msg && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium text-white
          ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
          {toast.type === 'error' ? '✗' : '✓'} {toast.msg}
        </div>
      )}

      <div className="max-w-2xl space-y-6">

        {/* Fund Amount */}
        <SettingSection title="Regular Fund Amount">
          <p className="text-sm text-gray-500">Default monthly contribution for all members.</p>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="label">Amount (Rs.)</label>
              <input className="input" type="number" min="0"
                value={fundAmount}
                onChange={e => setFundAmount(e.target.value)} />
            </div>
            <button onClick={saveFundAmount} disabled={saving === 'fund'} className="btn-primary">
              {saving === 'fund' ? 'Saving...' : 'Save'}
            </button>
          </div>
          <p className="text-xs text-gray-400">Historical records keep their original amount.</p>
        </SettingSection>

        {/* Admin Credentials */}
        <SettingSection title="Admin Credentials">
          <p className="text-sm text-gray-500">
            Current admin email: <strong>{auth.currentUser?.email}</strong>
          </p>
          <div className="space-y-3">
            <div>
              <label className="label">Current Password *</label>
              <div className="relative">
                <input className="input pr-10" type={showPw.curr ? 'text' : 'password'}
                  placeholder="Enter current password"
                  value={adminForm.currentPassword}
                  onChange={e => setAdminForm(p => ({ ...p, currentPassword: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, curr: !p.curr }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                  {showPw.curr ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label className="label">New Email (optional)</label>
              <input className="input" type="email" placeholder="Enter new email"
                value={adminForm.newEmail}
                onChange={e => setAdminForm(p => ({ ...p, newEmail: e.target.value }))} />
            </div>
            <div>
              <label className="label">New Password (optional)</label>
              <div className="relative">
                <input className="input pr-10" type={showPw.adminNew ? 'text' : 'password'}
                  placeholder="Enter new password"
                  value={adminForm.newPassword}
                  onChange={e => setAdminForm(p => ({ ...p, newPassword: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, adminNew: !p.adminNew }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                  {showPw.adminNew ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button onClick={saveAdminCredentials} disabled={saving === 'admin'} className="btn-primary">
              {saving === 'admin' ? 'Saving...' : 'Update Admin Credentials'}
            </button>
          </div>
        </SettingSection>

        {/* User Credentials */}
        <SettingSection title="User (Member) Credentials">
          <p className="text-sm text-gray-500">All members share this single login.</p>
          <div className="space-y-3">
            <div>
              <label className="label">New User Email (optional)</label>
              <input className="input" type="email" placeholder="Enter new user email"
                value={userForm.newUserEmail}
                onChange={e => setUserForm(p => ({ ...p, newUserEmail: e.target.value }))} />
            </div>
            <div>
              <label className="label">New User Password (optional)</label>
              <div className="relative">
                <input className="input pr-10" type={showPw.userNew ? 'text' : 'password'}
                  placeholder="Enter new user password"
                  value={userForm.newUserPassword}
                  onChange={e => setUserForm(p => ({ ...p, newUserPassword: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, userNew: !p.userNew }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                  {showPw.userNew ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button onClick={saveUserCredentials} disabled={saving === 'user'} className="btn-primary">
              {saving === 'user' ? 'Saving...' : 'Update User Credentials'}
            </button>
          </div>
          <p className="text-xs text-gray-400">
            ⚠️ User email/password Firebase Console se update karna hoga:<br />
            <strong>Firebase Console → Authentication → Users → user@gmail.com → Edit</strong>
          </p>
        </SettingSection>

      </div>
    </AdminLayout>
  )
}