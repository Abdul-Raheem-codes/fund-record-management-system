import { useEffect, useState } from 'react'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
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
  const [settings, setSettings] = useState({
    regularFundAmount: 2500,
    adminUsername: '', adminPassword: '',
    userUsername: '',  userPassword: '',
  })
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(null) // which section is saving
  const [toast, setToast]       = useState('')
  const [showPw, setShowPw]     = useState({ adminPw: false, userPw: false })

  useEffect(() => {
    getDoc(doc(db, 'settings', 'main')).then(snap => {
      if (snap.exists()) setSettings(snap.data())
      setLoading(false)
    })
  }, [])

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  const save = async (section, data) => {
    setSaving(section)
    try {
      await updateDoc(doc(db, 'settings', 'main'), data)
      setSettings(p => ({ ...p, ...data }))
      showToast('Settings saved successfully!')
    } catch {
      showToast('Error saving. Please try again.')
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
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium animate-pulse">
          ✓ {toast}
        </div>
      )}

      <div className="max-w-2xl space-y-6">

        {/* Fund Amount */}
        <SettingSection title="Regular Fund Amount">
          <p className="text-sm text-gray-500">The default monthly contribution amount for all members.</p>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="label">Amount (Rs.)</label>
              <input className="input" type="number" min="0"
                value={settings.regularFundAmount}
                onChange={e => setSettings(p => ({ ...p, regularFundAmount: e.target.value }))} />
            </div>
            <button onClick={() => save('fund', { regularFundAmount: Number(settings.regularFundAmount) })}
              disabled={saving === 'fund'} className="btn-primary">
              {saving === 'fund' ? 'Saving...' : 'Save'}
            </button>
          </div>
          <p className="text-xs text-gray-400">Note: Changing this only affects new records. Existing records keep their original amount.</p>
        </SettingSection>

        {/* Admin Credentials */}
        <SettingSection title="Admin Credentials">
          <div className="space-y-3">
            <div>
              <label className="label">Admin Username</label>
              <input className="input" value={settings.adminUsername}
                onChange={e => setSettings(p => ({ ...p, adminUsername: e.target.value }))} />
            </div>
            <div>
              <label className="label">Admin Password</label>
              <div className="relative">
                <input className="input pr-10" type={showPw.adminPw ? 'text' : 'password'}
                  value={settings.adminPassword}
                  onChange={e => setSettings(p => ({ ...p, adminPassword: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, adminPw: !p.adminPw }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs">
                  {showPw.adminPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button onClick={() => save('admin', { adminUsername: settings.adminUsername, adminPassword: settings.adminPassword })}
              disabled={saving === 'admin' || !settings.adminUsername || !settings.adminPassword}
              className="btn-primary">
              {saving === 'admin' ? 'Saving...' : 'Update Admin Credentials'}
            </button>
          </div>
        </SettingSection>

        {/* User Credentials */}
        <SettingSection title="User (Member) Credentials">
          <p className="text-sm text-gray-500">All members share this single login.</p>
          <div className="space-y-3">
            <div>
              <label className="label">User Username</label>
              <input className="input" value={settings.userUsername}
                onChange={e => setSettings(p => ({ ...p, userUsername: e.target.value }))} />
            </div>
            <div>
              <label className="label">User Password</label>
              <div className="relative">
                <input className="input pr-10" type={showPw.userPw ? 'text' : 'password'}
                  value={settings.userPassword}
                  onChange={e => setSettings(p => ({ ...p, userPassword: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(p => ({ ...p, userPw: !p.userPw }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs">
                  {showPw.userPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button onClick={() => save('user', { userUsername: settings.userUsername, userPassword: settings.userPassword })}
              disabled={saving === 'user' || !settings.userUsername || !settings.userPassword}
              className="btn-primary">
              {saving === 'user' ? 'Saving...' : 'Update User Credentials'}
            </button>
          </div>
        </SettingSection>

      </div>
    </AdminLayout>
  )
}
