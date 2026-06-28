import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/config";
import AdminLayout from "../../components/AdminLayout";
import StatCard from "../../components/StatCard";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    members: 0,
    totalFund: 0,
    totalLoans: 0,
    totalInstallments: 0,
    netCash: 0,
    requests: 0,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const [membersSnap, recordsSnap, loansSnap] = await Promise.all([
          getDocs(collection(db, "members")),
          getDocs(collection(db, "records")),
          getDocs(collection(db, "loanRequests")),
        ]);

        let totalFund = 0,
          totalLoans = 0,
          totalInstallments = 0;

        recordsSnap.forEach((d) => {
          totalFund += Number(d.data().regularFund || 0);
          totalLoans += Number(d.data().loan || 0);
          totalInstallments += Number(d.data().installment || 0);
        });

        // ✅ Net Cash = Fund Collected - Loans Given + Installments Received
        const amountInCircle = Math.max(0, totalLoans - totalInstallments);
        const netCash = totalFund - amountInCircle;
        setStats({
          members: membersSnap.size,
          totalFund,
          totalLoans: amountInCircle,
          netCash,
          requests: loansSnap.size,
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const fmt = (n) => `Rs. ${Number(n).toLocaleString()}`;

  const quickLinks = [
    { label: "Add Member", path: "/admin/members", color: "bg-[#1E3A5F]" },
    { label: "Add Record", path: "/admin/records", color: "bg-[#2E86AB]" },
    { label: "Loan Requests", path: "/admin/loans", color: "bg-[#E67E22]" },
    { label: "Settings", path: "/admin/settings", color: "bg-[#27AE60]" },
  ];

  return (
    <AdminLayout title="Dashboard">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1E3A5F]" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Stats — 2 cols on mobile, 3 on lg */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-5">
            <StatCard
              label="Total Members"
              value={stats.members}
              color="blue"
              icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            />
            <StatCard
              label="Total Fund Collected"
              value={fmt(stats.totalFund)}
              color="green"
              icon="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
            />
            <StatCard
              label="Total Amount Incircle"
              value={fmt(stats.totalLoans)}
              color="orange"
              icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
            {/* ✅ New card */}

            <StatCard
              label="Net Cash in Hand"
              value={fmt(stats.netCash)}
              color={stats.netCash >= 0 ? "green" : "red"}
              icon="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
            />
          </div>

          {/* Loan requests alert */}
          {stats.requests > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-orange-600"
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
                </div>
                <p className="text-sm font-medium text-orange-800">
                  {stats.requests} pending loan request
                  {stats.requests > 1 ? "s" : ""} waiting for review
                </p>
              </div>
              <button
                onClick={() => navigate("/admin/loans")}
                className="text-sm font-medium text-orange-600 hover:text-orange-800"
              >
                View →
              </button>
            </div>
          )}

          {/* Quick Actions */}
          <div>
            <h2 className="text-base font-semibold text-gray-700 mb-4">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {quickLinks.map(({ label, path, color }) => (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className={`${color} text-white rounded-xl p-4 text-sm font-medium text-left hover:opacity-90 transition-opacity shadow-sm`}
                >
                  {label}
                  <svg
                    className="w-4 h-4 mt-2 opacity-70"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
