import { useEffect, useState } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase/config";
import AdminLayout from "../../components/AdminLayout";
import { useNavigate } from "react-router-dom";

export default function AdminMemberView() {
  const [members, setMembers] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null); // selected member
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      const [mSnap, rSnap] = await Promise.all([
        getDocs(query(collection(db, "members"), orderBy("createdAt", "asc"))),
        getDocs(collection(db, "records")),
      ]);
      setMembers(mSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setRecords(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
  }, []);

  const fmt = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

  const memberColor = (name) => {
    const colors = [
      "bg-blue-500",
      "bg-purple-500",
      "bg-green-500",
      "bg-orange-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-teal-500",
      "bg-pink-500",
    ];
    let hash = 0;
    for (let c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const getMemberStats = (memberId) => {
    const mRecs = records.filter((r) => r.memberId === memberId);
    const totalFund = mRecs.reduce((s, r) => s + Number(r.regularFund || 0), 0);
    const totalLoan = mRecs.reduce((s, r) => s + Number(r.loan || 0), 0);
    const totalInstallment = mRecs.reduce(
      (s, r) => s + Number(r.installment || 0),
      0,
    );
    const remainingLoan = Math.max(0, totalLoan - totalInstallment);
    return { mRecs, totalFund, totalLoan, totalInstallment, remainingLoan };
  };

  const filtered = members.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()),
  );

  const MONTH_ORDER = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // ── Detail View ──────────────────────────────────────────────────────
  if (selected) {
    const { mRecs, totalFund, totalLoan, totalInstallment, remainingLoan } =
      getMemberStats(selected.id);
    const sortedRecs = [...mRecs].sort((a, b) =>
      b.year !== a.year
        ? b.year - a.year
        : MONTH_ORDER.indexOf(b.month) - MONTH_ORDER.indexOf(a.month),
    );

    const statCards = [
      {
        label: "Total Fund Submitted",
        value: fmt(totalFund),
        color: "text-green-600",
        bg: "bg-green-50 border-green-100",
      },
      {
        label: "Total Loan Taken",
        value: fmt(totalLoan),
        color: "text-orange-600",
        bg: "bg-orange-50 border-orange-100",
      },
      {
        label: "Total Installments Paid",
        value: fmt(totalInstallment),
        color: "text-purple-600",
        bg: "bg-purple-50 border-purple-100",
      },
      {
        label: "Remaining Loan",
        value: fmt(Math.max(remainingLoan, 0)),
        color: remainingLoan > 0 ? "text-red-600" : "text-green-600",
        bg:
          remainingLoan > 0
            ? "bg-red-50 border-red-100"
            : "bg-green-50 border-green-100",
      },
    ];

    return (
      <AdminLayout title="Member Detail View">
        <div className="space-y-6">
          {/* Back */}
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Members
          </button>

          {/* Member Header */}
          <div className="card flex items-center gap-4">
            <div
              className={`w-14 h-14 ${memberColor(selected.name)} rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0`}
            >
              {selected.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {selected.name}
              </h2>
              <div className="flex items-center gap-4 mt-1">
                {selected.phone && (
                  <p className="text-sm text-gray-400">📞 {selected.phone}</p>
                )}
                {selected.joinDate && (
                  <p className="text-sm text-gray-400">
                    📅 Joined: {selected.joinDate}
                  </p>
                )}
                <p className="text-sm text-gray-400">{mRecs.length} records</p>
              </div>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map(({ label, value, color, bg }) => (
              <div key={label} className={`rounded-xl border p-4 ${bg}`}>
                <p className="text-xs text-gray-500 font-medium leading-tight">
                  {label}
                </p>
                <p className={`text-lg font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Loan Status */}
          {remainingLoan > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
              <svg
                className="w-5 h-5 text-red-500 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <p className="text-sm text-red-700">
                Remaining loan: <strong>{fmt(remainingLoan)}</strong>
              </p>
            </div>
          )}
          {totalLoan > 0 && remainingLoan <= 0 && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
              <svg
                className="w-5 h-5 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-sm text-green-700 font-medium">
                All loans cleared! ✓
              </p>
            </div>
          )}

          {/* History Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-700">Monthly History</h2>
            </div>
            {sortedRecs.length === 0 ? (
              <div className="text-center py-16 text-gray-400 text-sm">
                No records yet for this member.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      {[
                        "Year",
                        "Month",
                        "Regular Fund",
                        "Loan",
                        "Installment",
                        "Remaining Loan",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {sortedRecs.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-medium text-gray-700">
                          {r.year}
                        </td>
                        <td className="px-5 py-3.5 text-gray-600">{r.month}</td>
                        <td className="px-5 py-3.5 text-green-700 font-medium">
                          {fmt(r.regularFund)}
                        </td>
                        <td className="px-5 py-3.5 text-orange-600">
                          {r.loan > 0 ? (
                            fmt(r.loan)
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-blue-600">
                          {r.installment > 0 ? (
                            fmt(r.installment)
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          {(() => {
                            const MONTH_ORDER = [
                              "January",
                              "February",
                              "March",
                              "April",
                              "May",
                              "June",
                              "July",
                              "August",
                              "September",
                              "October",
                              "November",
                              "December",
                            ];
                            const upToNow = sortedRecs.filter(
                              (x) =>
                                Number(x.year) < Number(r.year) ||
                                (Number(x.year) === Number(r.year) &&
                                  MONTH_ORDER.indexOf(x.month) <=
                                    MONTH_ORDER.indexOf(r.month)),
                            );
                            const hasLoan = upToNow.some(
                              (x) => Number(x.loan || 0) > 0,
                            );
                            if (!hasLoan)
                              return <span className="text-gray-300">—</span>;
                            const totalL = upToNow.reduce(
                              (s, x) => s + Number(x.loan || 0),
                              0,
                            );
                            const totalI = upToNow.reduce(
                              (s, x) => s + Number(x.installment || 0),
                              0,
                            );
                            const rem = Math.max(0, totalL - totalI);
                            return rem > 0 ? (
                              <span className="text-red-600 font-medium">
                                {fmt(rem)}
                              </span>
                            ) : (
                              <span className="badge-green">Clear</span>
                            );
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </AdminLayout>
    );
  }

  // ── Cards View ───────────────────────────────────────────────────────
  return (
    <AdminLayout title="Member Overview">
      <div className="space-y-6">
        <input
          className="input max-w-xs"
          placeholder="Search members..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16 text-gray-400 text-sm">
            No members found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((m) => {
              const { mRecs, totalFund, remainingLoan } = getMemberStats(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => setSelected(m)}
                  className="card text-center hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group"
                >
                  <div
                    className={`w-14 h-14 ${memberColor(m.name)} rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-3`}
                  >
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <p className="font-semibold text-gray-800 text-sm leading-tight">
                    {m.name}
                  </p>
                  {m.phone && (
                    <p className="text-xs text-gray-400 mt-0.5">{m.phone}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {mRecs.length} records
                  </p>
                  <p className="text-xs font-medium text-green-600 mt-1">
                    {fmt(totalFund)}
                  </p>
                  {remainingLoan > 0 && (
                    <p className="text-xs font-medium text-red-500 mt-0.5">
                      Loan: {fmt(remainingLoan)}
                    </p>
                  )}
                  <p className="text-xs text-[#2E86AB] mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    View Details →
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
