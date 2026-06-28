import { useEffect, useState } from 'react'
import { collection, getDocs, addDoc, serverTimestamp, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase/config'
import UserLayout from '../../components/UserLayout'
import { useNavigate } from 'react-router-dom'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function UserDashboard() {
  const [members, setMembers]   = useState([])
  const [records, setRecords]   = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)
  const [loanForm, setLoanForm] = useState({ name: '', loanAmount: '', reason: '' })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast]       = useState('')
  const navigate = useNavigate()

  const load = async () => {
    setLoading(true)
    const [mSnap, rSnap, lSnap] = await Promise.all([
      getDocs(query(collection(db, 'members'), orderBy('createdAt', 'asc'))),
      getDocs(collection(db, 'records')),
      getDocs(query(collection(db, 'loanRequests'), orderBy('submittedAt', 'desc'))),
    ])
    setMembers(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    setRecords(rSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    setRequests(lSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // ✅ Correct formula
  const totalFund         = records.reduce((s, r) => s + Number(r.regularFund  || 0), 0)
  const totalLoansGiven   = records.reduce((s, r) => s + Number(r.loan         || 0), 0)
  const totalInstallments = records.reduce((s, r) => s + Number(r.installment  || 0), 0)
  const amountInCircle    = Math.max(0, totalLoansGiven - totalInstallments) // active loan amount
  const netCash           = totalFund - amountInCircle

  const fmt = n => `Rs. ${Number(n).toLocaleString()}`

  const chartData = [
    { name: 'Net Cash',       value: Math.max(netCash, 0) },
    { name: 'Amount in Circle', value: amountInCircle     },
  ]
  const COLORS = ['#27AE60', '#E67E22']

  const handleLoanSubmit = async (e) => {
    e.preventDefault()
    if (!loanForm.name.trim() || !loanForm.loanAmount || !loanForm.reason.trim()) return
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'loanRequests'), {
        name:        loanForm.name.trim(),
        loanAmount:  Number(loanForm.loanAmount),
        reason:      loanForm.reason.trim(),
        submittedAt: serverTimestamp(),
      })
      setLoanForm({ name: '', loanAmount: '', reason: '' })
      setToast('Loan request submitted!')
      setTimeout(() => setToast(''), 3000)
      await load()
    } finally { setSubmitting(false) }
  }

  const downloadPDF = () => {
    const doc2 = new jsPDF()
    doc2.setFontSize(18)
    doc2.setTextColor(30, 58, 95)
    doc2.text('Fund Collection Report', 14, 22)
    doc2.setFontSize(10)
    doc2.setTextColor(120)
    doc2.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30)

    const rows = members.map(m => {
      const memberRecords = records.filter(r => r.memberId === m.id)
      const total = memberRecords.reduce((s, r) => s + Number(r.regularFund || 0), 0)
      return [m.name, `Rs. ${total.toLocaleString()}`]
    })
    rows.push(['TOTAL', `Rs. ${totalFund.toLocaleString()}`])

    autoTable(doc2, {
      head: [['Member Name', 'Total Regular Fund Collected']],
      body: rows,
      startY: 38,
      headStyles: { fillColor: [30, 58, 95], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [240, 244, 248] },
      styles: { fontSize: 10 },
      didParseCell: (data) => {
        if (data.row.index === rows.length - 1) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [39, 174, 96]
          data.cell.styles.textColor = [255, 255, 255]
        }
      }
    })
    doc2.save('fund-collection-report.pdf')
  }

  const memberColor = (name) => {
    const colors = ['bg-blue-500','bg-purple-500','bg-green-500','bg-orange-500','bg-red-500','bg-indigo-500','bg-teal-500','bg-pink-500']
    let hash = 0
    for (let c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash)
    return colors[Math.abs(hash) % colors.length]
  }

  return (
    <UserLayout title="Dashboard">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
        </div>
      ) : (
        <div className="space-y-8">

          {/* Toast */}
          {toast && (
            <div className="fixed top-20 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
              ✓ {toast}
            </div>
          )}

          {/* ✅ Stats — 3 cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="card text-center">
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Total Fund Collected</p>
              <p className="text-3xl font-bold text-[#1E3A5F] mt-1">{fmt(totalFund)}</p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Amount in Circle</p>
              <p className="text-3xl font-bold text-orange-500 mt-1">{fmt(amountInCircle)}</p>
            </div>
            <div className="card text-center border-2 border-green-200">
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Net Cash in Hand</p>
              <p className={`text-3xl font-bold mt-1 ${netCash >= 0 ? 'text-green-600' : 'text-red-500'}`}>{fmt(netCash)}</p>
            </div>
          </div>

          {/* Chart + PDF */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="font-semibold text-gray-700 mb-4">Fund Overview</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={90}
                    paddingAngle={4} dataKey="value">
                    {chartData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="card flex flex-col justify-center items-center text-center gap-4">
              <div className="w-14 h-14 bg-[#1E3A5F]/10 rounded-2xl flex items-center justify-center">
                <svg className="w-7 h-7 text-[#1E3A5F]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Fund Collection Report</h3>
                <p className="text-sm text-gray-400 mt-1">Download overall regular fund collected per member</p>
              </div>
              <button onClick={downloadPDF} className="btn-primary flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download PDF
              </button>
            </div>
          </div>

          {/* Member Cards */}
          <div>
            <h2 className="font-semibold text-gray-700 mb-4">Fund Members ({members.length})</h2>
            {members.length === 0 ? (
              <div className="card text-center py-12 text-gray-400 text-sm">No members added yet.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {members.map(m => {
                  const mRecs = records.filter(r => r.memberId === m.id)
                  const total = mRecs.reduce((s, r) => s + Number(r.regularFund || 0), 0)
                  return (
                    <button key={m.id} onClick={() => navigate(`/user/member/${m.id}`)}
                      className="card text-center hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group">
                      <div className={`w-14 h-14 ${memberColor(m.name)} rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-3`}>
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="font-semibold text-gray-800 text-sm leading-tight">{m.name}</p>
                      <p className="text-xs text-gray-400 mt-1">{mRecs.length} records</p>
                      <p className="text-xs font-medium text-green-600 mt-1">{fmt(total)}</p>
                      <p className="text-xs text-[#2E86AB] mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View Details →</p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Loan Request Form + Notice Board */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="font-semibold text-gray-700 mb-4">Submit Loan Request</h2>
              <form onSubmit={handleLoanSubmit} className="space-y-3">
                <div>
                  <label className="label">Your Name</label>
                  <input className="input" placeholder="Enter your full name"
                    value={loanForm.name} onChange={e => setLoanForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Loan Amount (Rs.)</label>
                  <input className="input" type="number" min="1" placeholder="e.g. 10000"
                    value={loanForm.loanAmount} onChange={e => setLoanForm(p => ({ ...p, loanAmount: e.target.value }))} required />
                </div>
                <div>
                  <label className="label">Reason for Loan</label>
                  <textarea className="input resize-none h-20" placeholder="Briefly explain why you need this loan..."
                    value={loanForm.reason} onChange={e => setLoanForm(p => ({ ...p, reason: e.target.value }))} required />
                </div>
                <button type="submit" disabled={submitting} className="btn-accent w-full">
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            </div>

            <div className="card">
              <h2 className="font-semibold text-gray-700 mb-4">
                Loan Requests Notice Board
                <span className="ml-2 badge-orange">{requests.length}</span>
              </h2>
              {requests.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-sm">No loan requests yet.</div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {requests.map(r => (
                    <div key={r.id} className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg border border-orange-100">
                      <div className="w-9 h-9 bg-orange-200 rounded-full flex items-center justify-center text-orange-800 font-bold text-sm flex-shrink-0">
                        {r.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-gray-800 text-sm">{r.name}</p>
                          <span className="badge-orange">{fmt(r.loanAmount)}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{r.reason}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {r.submittedAt?.toDate ? r.submittedAt.toDate().toLocaleDateString() : 'Recently'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </UserLayout>
  )
}