import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, getDocs, collection, query, where, orderBy } from 'firebase/firestore'
import { db } from '../../firebase/config'
import UserLayout from '../../components/UserLayout'

export default function MemberDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [member, setMember]   = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [defaultFund, setDefaultFund] = useState(2500)

  useEffect(() => {
    async function load() {
      const [mSnap, rSnap, sSnap] = await Promise.all([
        getDoc(doc(db, 'members', id)),
        getDocs(query(collection(db, 'records'), where('memberId', '==', id), orderBy('year', 'desc'))),
        getDoc(doc(db, 'settings', 'main')),
      ])
      if (!mSnap.exists()) { navigate('/user'); return }
      setMember({ id: mSnap.id, ...mSnap.data() })
      // sort by year desc, then month
      const MONTH_ORDER = ['January','February','March','April','May','June','July','August','September','October','November','December']
      const recs = rSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      recs.sort((a, b) => b.year !== a.year ? b.year - a.year : MONTH_ORDER.indexOf(b.month) - MONTH_ORDER.indexOf(a.month))
      setRecords(recs)
      if (sSnap.exists()) setDefaultFund(sSnap.data().regularFundAmount || 2500)
      setLoading(false)
    }
    load()
  }, [id])

  const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`

  const totalSubmission  = records.reduce((s, r) => s + Number(r.regularFund || 0), 0)
  const totalLoan        = records.reduce((s, r) => s + Number(r.loan || 0), 0)
  const totalInstalment  = records.reduce((s, r) => s + Number(r.installment || 0), 0)
  const remainingLoan    = records.length > 0 ? Number(records[0].remainingLoan || 0) : 0

  const statCards = [
    { label: 'Total Fund Submitted',   value: fmt(totalSubmission), color: 'text-green-600',  bg: 'bg-green-50 border-green-100' },
    { label: 'Regular Per Month Fund', value: fmt(defaultFund),     color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-100' },
    { label: 'Total Loan Taken',       value: fmt(totalLoan),       color: 'text-orange-600', bg: 'bg-orange-50 border-orange-100' },
    { label: 'Total Installments Paid',value: fmt(totalInstalment), color: 'text-purple-600', bg: 'bg-purple-50 border-purple-100' },
    { label: 'Remaining Loan',         value: fmt(remainingLoan),   color: remainingLoan > 0 ? 'text-red-600' : 'text-green-600', bg: remainingLoan > 0 ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100' },
  ]

  if (loading) return (
    <UserLayout title="Member Details">
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
      </div>
    </UserLayout>
  )

  return (
    <UserLayout title="Member Details">
      <div className="space-y-8">
        {/* Back + Header */}
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/user')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#1E3A5F] rounded-full flex items-center justify-center text-white text-xl font-bold">
              {member?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">{member?.name}</h1>
              <p className="text-sm text-gray-400">{records.length} monthly records</p>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statCards.map(({ label, value, color, bg }) => (
            <div key={label} className={`rounded-xl border p-4 ${bg}`}>
              <p className="text-xs text-gray-500 font-medium leading-tight">{label}</p>
              <p className={`text-lg font-bold mt-1 ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Loan status banner */}
        {remainingLoan > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm text-red-700">
              Remaining loan to pay: <strong>{fmt(remainingLoan)}</strong>
            </p>
          </div>
        )}
        {totalLoan > 0 && remainingLoan === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
            <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-green-700 font-medium">All loans cleared! ✓</p>
          </div>
        )}

        {/* History Table */}
        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-700">Monthly History</h2>
          </div>
          {records.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm">No records yet for this member.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {['Year','Month','Regular Fund','Loan','Installment','Remaining Loan'].map(h => (
                      <th key={h} className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {records.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-gray-700">{r.year}</td>
                      <td className="px-5 py-3.5 text-gray-600">{r.month}</td>
                      <td className="px-5 py-3.5 text-green-700 font-medium">{fmt(r.regularFund)}</td>
                      <td className="px-5 py-3.5 text-orange-600">{r.loan > 0 ? fmt(r.loan) : <span className="text-gray-300">—</span>}</td>
                      <td className="px-5 py-3.5 text-blue-600">{r.installment > 0 ? fmt(r.installment) : <span className="text-gray-300">—</span>}</td>
                      <td className="px-5 py-3.5">
                        {r.remainingLoan > 0
                          ? <span className="text-red-600 font-medium">{fmt(r.remainingLoan)}</span>
                          : <span className="badge-green">Clear</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  )
}
