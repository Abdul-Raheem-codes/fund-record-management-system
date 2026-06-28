import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
  getDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../../firebase/config";
import AdminLayout from "../../components/AdminLayout";
import Modal from "../../components/Modal";

const MONTHS = [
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

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - i);

const EMPTY = {
  memberId: "",
  month: "January",
  year: CURRENT_YEAR,
  regularFund: 2500,
  loan: 0,
  installment: 0,
};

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

export default function AdminRecords() {
  const [records, setRecords] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({
    open: false,
    mode: "add",
    record: null,
  });
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delModal, setDelModal] = useState({ open: false, record: null });
  const [delAllModal, setDelAllModal] = useState(false);
  const [filter, setFilter] = useState({ member: "", month: "", year: "" });
  const [defaultFund, setDefaultFund] = useState(2500);
  const [dupError, setDupError] = useState("");

  const getRecordRemaining = (r) => {
    const upToNow = records.filter(
      (x) =>
        x.memberId === r.memberId &&
        (Number(x.year) < Number(r.year) ||
          (Number(x.year) === Number(r.year) &&
            MONTH_ORDER.indexOf(x.month) <= MONTH_ORDER.indexOf(r.month))),
    );
    const totalLoan = upToNow.reduce((s, x) => s + Number(x.loan || 0), 0);
    const totalInst = upToNow.reduce(
      (s, x) => s + Number(x.installment || 0),
      0,
    );
    const hasLoanUpToNow = upToNow.some((x) => Number(x.loan || 0) > 0);
    if (!hasLoanUpToNow) return null;
    return Math.max(0, totalLoan - totalInst);
  };

  const calcRemaining = () => {
    if (!form.memberId) return null;
    const upToNow = records.filter(
      (x) =>
        x.memberId === form.memberId &&
        (modal.mode === "add" || x.id !== modal.record?.id) &&
        (Number(x.year) < Number(form.year) ||
          (Number(x.year) === Number(form.year) &&
            MONTH_ORDER.indexOf(x.month) <= MONTH_ORDER.indexOf(form.month))),
    );
    const totalLoan =
      upToNow.reduce((s, x) => s + Number(x.loan || 0), 0) +
      Number(form.loan || 0);
    const totalInst =
      upToNow.reduce((s, x) => s + Number(x.installment || 0), 0) +
      Number(form.installment || 0);
    if (totalLoan === 0) return null;
    return Math.max(0, totalLoan - totalInst);
  };

  const load = async () => {
    setLoading(true);
    const [membSnap, recSnap, setSnap] = await Promise.all([
      getDocs(query(collection(db, "members"), orderBy("createdAt", "asc"))),
      getDocs(query(collection(db, "records"), orderBy("year", "desc"))),
      getDoc(doc(db, "settings", "main")),
    ]);
    setMembers(membSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setRecords(recSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    if (setSnap.exists())
      setDefaultFund(setSnap.data().regularFundAmount || 2500);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setForm({ ...EMPTY, regularFund: defaultFund });
    setDupError("");
    setModal({ open: true, mode: "add", record: null });
  };

  const openEdit = (r) => {
    setForm({
      memberId: r.memberId,
      month: r.month,
      year: r.year,
      regularFund: r.regularFund,
      loan: r.loan,
      installment: r.installment,
    });
    setDupError("");
    setModal({ open: true, mode: "edit", record: r });
  };

  const memberName = (id) => members.find((m) => m.id === id)?.name || "—";

  const handleSave = async () => {
    if (!form.memberId) return;
    const duplicate = records.find(
      (r) =>
        r.memberId === form.memberId &&
        r.month === form.month &&
        Number(r.year) === Number(form.year) &&
        (modal.mode === "add" || r.id !== modal.record?.id),
    );
    if (duplicate) {
      setDupError(
        `${memberName(form.memberId)}'s record for ${form.month} ${form.year} already exists!`,
      );
      return;
    }

    // ── Join date check ──────────────────────────────────────────────
    const selectedMember = members.find((m) => m.id === form.memberId);
    if (selectedMember?.joinDate) {
      const joinDate = new Date(selectedMember.joinDate);
      const joinYear = joinDate.getFullYear();
      const joinMonth = joinDate.getMonth(); // 0-indexed

      const recordYear = Number(form.year);
      const recordMonth = MONTH_ORDER.indexOf(form.month); // 0-indexed

      const joinMonthIndex = joinYear * 12 + joinMonth;
      const recordMonthIndex = recordYear * 12 + recordMonth;

      if (recordMonthIndex < joinMonthIndex) {
        const joinFormatted = new Date(
          selectedMember.joinDate,
        ).toLocaleDateString("en-PK", {
          month: "long",
          year: "numeric",
        });
        setDupError(
          `${memberName(form.memberId)} joined in ${joinFormatted}. Cannot add record before join date!`,
        );
        return;
      }
    }
    setSaving(true);
    try {
      const remaining = calcRemaining();
      const data = {
        memberId: form.memberId,
        memberName: memberName(form.memberId),
        month: form.month,
        year: Number(form.year),
        regularFund: Number(form.regularFund),
        loan: Number(form.loan),
        installment: Number(form.installment),
        remainingLoan: remaining !== null ? remaining : 0,
        updatedAt: serverTimestamp(),
      };
      if (modal.mode === "add") {
        await addDoc(collection(db, "records"), {
          ...data,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, "records", modal.record.id), data);
      }
      setModal({ open: false, mode: "add", record: null });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!delModal.record) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, "records", delModal.record.id));
      setDelModal({ open: false, record: null });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAll = async () => {
    setSaving(true);
    try {
      const snap = await getDocs(collection(db, "records"));
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      setDelAllModal(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const filtered = records.filter(
    (r) =>
      (!filter.member || r.memberId === filter.member) &&
      (!filter.month || r.month === filter.month) &&
      (!filter.year || String(r.year) === filter.year),
  );

  const fmt = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
  const remaining = calcRemaining();

  return (
    <AdminLayout title="Monthly Records">
      <div className="space-y-6">
        {/* ── Filters + Buttons — mobile responsive ── */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <div className="flex flex-wrap gap-2 flex-1">
            <select
              className="input flex-1 min-w-[120px]"
              value={filter.member}
              onChange={(e) =>
                setFilter((p) => ({ ...p, member: e.target.value }))
              }
            >
              <option value="">All Members</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              className="input flex-1 min-w-[100px]"
              value={filter.month}
              onChange={(e) =>
                setFilter((p) => ({ ...p, month: e.target.value }))
              }
            >
              <option value="">All Months</option>
              {MONTHS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <select
              className="input flex-1 min-w-[80px]"
              value={filter.year}
              onChange={(e) =>
                setFilter((p) => ({ ...p, year: e.target.value }))
              }
            >
              <option value="">All Years</option>
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <button
              onClick={() => setFilter({ member: "", month: "", year: "" })}
              className="text-sm text-gray-500 hover:text-gray-700 px-2 whitespace-nowrap"
            >
              Clear
            </button>
          </div>
          <div className="flex gap-2 sm:ml-auto">
            <button
              onClick={() => setDelAllModal(true)}
              className="btn-danger flex items-center gap-1.5 text-sm flex-1 sm:flex-none justify-center"
            >
              <svg
                className="w-4 h-4 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              <span className="whitespace-nowrap">Delete All</span>
            </button>
            <button
              onClick={openAdd}
              className="btn-primary flex items-center gap-1.5 text-sm flex-1 sm:flex-none justify-center"
            >
              <svg
                className="w-4 h-4 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span className="whitespace-nowrap">Add Record</span>
            </button>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="card p-0 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-700">Records</h2>
            <span className="badge-blue">{filtered.length} records</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1E3A5F]" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm">
              No records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {[
                      "Member",
                      "Year",
                      "Month",
                      "Regular Fund",
                      "Loan",
                      "Installment",
                      "Remaining Loan",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((r) => {
                    const rem = getRecordRemaining(r);
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                          {r.memberName}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{r.year}</td>
                        <td className="px-4 py-3 text-gray-600">{r.month}</td>
                        <td className="px-4 py-3 text-green-700 font-medium">
                          {fmt(r.regularFund)}
                        </td>
                        <td className="px-4 py-3 text-orange-700">
                          {r.loan > 0 ? (
                            fmt(r.loan)
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-blue-700">
                          {r.installment > 0 ? (
                            fmt(r.installment)
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {rem === null ? (
                            <span className="text-gray-300">—</span>
                          ) : rem > 0 ? (
                            <span className="text-red-600 font-medium">
                              {fmt(rem)}
                            </span>
                          ) : (
                            <span className="badge-green">Clear</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEdit(r)}
                              className="text-xs btn-outline px-2 py-1"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() =>
                                setDelModal({ open: true, record: r })
                              }
                              className="text-xs btn-danger px-2 py-1"
                            >
                              Del
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Add/Edit Modal ── */}
      <Modal
        open={modal.open}
        onClose={() => setModal((p) => ({ ...p, open: false }))}
        title={modal.mode === "add" ? "Add Monthly Record" : "Edit Record"}
        size="lg"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {dupError && (
            <div className="col-span-1 sm:col-span-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              ⚠️ {dupError}
            </div>
          )}
          <div className="col-span-1 sm:col-span-2">
            <label className="label">Member *</label>
            <select
              className="input"
              value={form.memberId}
              onChange={(e) => {
                setForm((p) => ({ ...p, memberId: e.target.value }));
                setDupError("");
              }}
            >
              <option value="">Select member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Month *</label>
            <select
              className="input"
              value={form.month}
              onChange={(e) => {
                setForm((p) => ({ ...p, month: e.target.value }));
                setDupError("");
              }}
            >
              {MONTHS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Year *</label>
            <select
              className="input"
              value={form.year}
              onChange={(e) => {
                setForm((p) => ({ ...p, year: e.target.value }));
                setDupError("");
              }}
            >
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Regular Fund (Rs.)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={form.regularFund}
              onChange={(e) =>
                setForm((p) => ({ ...p, regularFund: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="label">Loan Given (Rs.)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={form.loan}
              onChange={(e) => setForm((p) => ({ ...p, loan: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Installment Paid (Rs.)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={form.installment}
              onChange={(e) =>
                setForm((p) => ({ ...p, installment: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="label">
              Remaining Loan (Rs.)
              <span className="ml-2 text-xs font-normal text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">
                Auto-calculated
              </span>
            </label>
            <div
              className={`input cursor-not-allowed select-none font-semibold ${
                remaining === null
                  ? "text-gray-400 bg-gray-50"
                  : remaining > 0
                    ? "text-red-600 bg-red-50"
                    : "text-green-600 bg-green-50"
              }`}
            >
              {remaining === null
                ? "—"
                : remaining > 0
                  ? fmt(remaining)
                  : "Rs. 0 — Clear ✓"}
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSave}
            disabled={saving || !form.memberId}
            className="btn-primary flex-1"
          >
            {saving
              ? "Saving..."
              : modal.mode === "add"
                ? "Add Record"
                : "Save Changes"}
          </button>
          <button
            onClick={() => setModal((p) => ({ ...p, open: false }))}
            className="btn-outline flex-1"
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* ── Delete Single ── */}
      <Modal
        open={delModal.open}
        onClose={() => setDelModal({ open: false, record: null })}
        title="Delete Record"
        size="sm"
      >
        <p className="text-sm text-gray-600 mb-4">
          Delete <strong>{delModal.record?.memberName}</strong>'s record for{" "}
          <strong>
            {delModal.record?.month} {delModal.record?.year}
          </strong>
          ? This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={handleDelete}
            disabled={saving}
            className="btn-danger flex-1"
          >
            {saving ? "Deleting..." : "Delete"}
          </button>
          <button
            onClick={() => setDelModal({ open: false, record: null })}
            className="btn-outline flex-1"
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* ── Delete ALL ── */}
      <Modal
        open={delAllModal}
        onClose={() => setDelAllModal(false)}
        title="Delete All Records"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <svg
              className="w-6 h-6 text-red-500 flex-shrink-0"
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
            <div>
              <p className="text-sm font-semibold text-red-700">
                Dangerous Action!
              </p>
              <p className="text-xs text-red-600 mt-0.5">
                All <strong>{records.length} records</strong> will be
                permanently deleted. This action cannot be undone!
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleDeleteAll}
              disabled={saving}
              className="btn-danger flex-1"
            >
              {saving ? "Deleting..." : "Yes, Delete All"}
            </button>
            <button
              onClick={() => setDelAllModal(false)}
              className="btn-outline flex-1"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
