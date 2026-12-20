"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Brand from "@/components/layout/Brand";
import { createClient } from "@/utils/supabase/client";

type TabId = "overview" | "sales" | "templates" | "categories" | "users";

interface PaymentRow {
  id: string;
  user_id: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: string;
  item_type: string;
  item_title: string | null;
  template_slug: string | null;
  created_at: string;
}

interface TemplateRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  r2_path: string;
  thumbnail_url: string | null;
  preview_url: string | null;
  source_url: string | null;
  engine: string;
  aspect_ratio: string;
  duration: string | null;
  price: number;
  is_active: boolean;
  category_id: string | null;
  created_at: string;
}

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  sort_order: number;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

interface InvitationRow {
  id: string;
  user_id: string;
  template_id: string;
  title: string;
  status: string | null;
  custom_domain: string | null;
  created_at: string;
}

interface OverviewData {
  admin: { id: string; email?: string };
  kpis: {
    totalRevenue: number;
    todayRevenue: number;
    revenue7d: number;
    revenue30d: number;
    totalOrders: number;
    capturedCount: number;
    pendingCount: number;
    failedCount: number;
    conversionRate: number;
    avgOrderValue: number;
    totalTemplates: number;
    activeTemplates: number;
    totalUsers: number;
    totalInvitations: number;
    totalRsvps: number;
    attendingRsvps: number;
  };
  dailySeries: { date: string; revenue: number; orders: number }[];
  salesByType: { type: string; count: number; revenue: number }[];
  topTemplates: { name: string; count: number; revenue: number }[];
  payments: PaymentRow[];
  templates: TemplateRow[];
  categories: CategoryRow[];
  profiles: ProfileRow[];
  invitations: InvitationRow[];
}

function formatInr(amount: number) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const EMPTY_TEMPLATE_FORM = {
  id: "",
  name: "",
  slug: "",
  description: "",
  r2_path: "",
  thumbnail_url: "",
  preview_url: "",
  source_url: "",
  engine: "frameflow-html-v1",
  aspect_ratio: "9:16",
  duration: "",
  price: 99,
  is_active: true,
  category_id: "",
};

export function AdminDashboard({ adminEmail }: { adminEmail?: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<TabId>("overview");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sales filters
  const [salesSearch, setSalesSearch] = useState("");
  const [salesStatus, setSalesStatus] = useState("all");

  // Template modal
  const [modalOpen, setModalOpen] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_TEMPLATE_FORM });

  // Category form
  const [catName, setCatName] = useState("");
  const [catOrder, setCatOrder] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load admin data");
      setData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  const openCreateTemplate = () => {
    setForm({ ...EMPTY_TEMPLATE_FORM });
    setModalOpen(true);
  };

  const openEditTemplate = (t: TemplateRow) => {
    setForm({
      id: t.id,
      name: t.name || "",
      slug: t.slug || "",
      description: t.description || "",
      r2_path: t.r2_path || "",
      thumbnail_url: t.thumbnail_url || "",
      preview_url: t.preview_url || "",
      source_url: t.source_url || "",
      engine: t.engine || "frameflow-html-v1",
      aspect_ratio: t.aspect_ratio || "9:16",
      duration: t.duration || "",
      price: Number(t.price ?? 99),
      is_active: t.is_active !== false,
      category_id: t.category_id || "",
    });
    setModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTemplate(true);
    setNotice(null);
    try {
      const isEdit = Boolean(form.id);
      const url = isEdit
        ? `/api/admin/templates/${encodeURIComponent(form.id)}`
        : "/api/admin/templates";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setModalOpen(false);
      setNotice(isEdit ? "Template updated." : "Template created.");
      await loadData();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleToggleTemplate = async (t: TemplateRow) => {
    const res = await fetch(`/api/admin/templates/${encodeURIComponent(t.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !(t.is_active !== false) }),
    });
    if (res.ok) {
      setNotice(`${t.name} is now ${t.is_active !== false ? "hidden" : "active"}.`);
      await loadData();
    }
  };

  const handleDeleteTemplate = async (t: TemplateRow) => {
    if (!confirm(`Delete template "${t.name}" (${t.slug})?`)) return;
    const res = await fetch(`/api/admin/templates/${encodeURIComponent(t.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice(`Deleted "${t.name}".`);
      await loadData();
    }
  };

  const handleUpdatePaymentStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/payments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice(`Payment marked as ${status}.`);
      await loadData();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName.trim(), sort_order: catOrder }),
    });
    if (res.ok) {
      setCatName("");
      setCatOrder(0);
      setNotice("Category added.");
      await loadData();
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"?`)) return;
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice(`Deleted category "${name}".`);
      await loadData();
    }
  };

  const filteredPayments = useMemo(() => {
    const list = data?.payments || [];
    const q = salesSearch.trim().toLowerCase();
    return list.filter((p) => {
      if (salesStatus !== "all" && p.status !== salesStatus) return false;
      if (!q) return true;
      return (
        p.razorpay_order_id?.toLowerCase().includes(q) ||
        p.razorpay_payment_id?.toLowerCase().includes(q) ||
        p.template_slug?.toLowerCase().includes(q) ||
        p.item_title?.toLowerCase().includes(q)
      );
    });
  }, [data?.payments, salesSearch, salesStatus]);

  const exportSalesCsv = () => {
    const rows = [
      ["Date", "Status", "Order ID", "Payment ID", "Type", "Template Slug", "Item Title", "Amount (INR)"],
      ...filteredPayments.map((p) => [
        p.created_at,
        p.status,
        p.razorpay_order_id,
        p.razorpay_payment_id || "",
        p.item_type,
        p.template_slug || "",
        (p.item_title || "").replace(/,/g, " "),
        String(Number(p.amount || 0) / 100),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `makemyinvites-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const maxDailyRev = useMemo(() => {
    const vals = (data?.dailySeries || []).map((d) => d.revenue);
    return Math.max(100, ...vals);
  }, [data?.dailySeries]);

  return (
    <div className="min-h-screen bg-[var(--cream)] pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center justify-between py-5">
        <Brand />
        <Link href="/templates" className="text-link">Gallery</Link>
      </div>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-[#d2b0a6]/35 p-5 sm:p-6 shadow-xs">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#ab254c]">
              Administration
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#40282a]">
              Studio dashboard
            </h1>
            {adminEmail && (
              <p className="text-xs text-[#40282a]/65 mt-0.5">
                Signed in as <span className="font-semibold">{adminEmail}</span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded-full bg-[#fcecef] hover:bg-[#f2e5d3] border border-[#d2b0a6]/40 text-xs font-semibold text-[#40282a]"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateTemplate}
              className="px-4 py-2 rounded-full bg-[#ab254c] hover:bg-[#84183b] text-[#fffcf8] text-xs font-bold"
            >
              + New Template
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 rounded-full border border-[#40282a]/20 text-xs font-semibold text-[#40282a] hover:bg-[#40282a] hover:text-white transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        {notice && (
          <div className="rounded-2xl bg-[#fcecef] border border-[#d2b0a6]/50 px-4 py-2.5 text-xs font-semibold text-[#ab254c] flex items-center justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-[#40282a]/60 hover:text-[#40282a]">✕</button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview & Analytics"],
              ["sales", "Sales & Payments"],
              ["templates", "Templates Manager"],
              ["categories", "Categories"],
              ["users", "Users & Invitations"],
            ] as [TabId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                tab === id
                  ? "bg-[#ab254c] text-[#fffcf8] shadow-md shadow-[#ab254c]/20"
                  : "bg-white border border-[#d2b0a6]/35 text-[#40282a]/80 hover:border-[#ab254c]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-16 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#ab254c] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold text-[#ab254c]">Loading live analytics…</p>
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl bg-white border border-red-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-red-700">{error || "Could not load data"}</p>
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Total Revenue", val: formatInr(data.kpis.totalRevenue), sub: `${data.kpis.capturedCount} paid orders` },
                    { label: "Last 30 Days", val: formatInr(data.kpis.revenue30d), sub: `7d: ${formatInr(data.kpis.revenue7d)}` },
                    { label: "Today Revenue", val: formatInr(data.kpis.todayRevenue), sub: `Avg: ${formatInr(data.kpis.avgOrderValue)}` },
                    { label: "Conversion Rate", val: `${data.kpis.conversionRate}%`, sub: `${data.kpis.pendingCount} pending · ${data.kpis.failedCount} failed` },
                    { label: "Templates", val: String(data.kpis.totalTemplates), sub: `${data.kpis.activeTemplates} active` },
                    { label: "Users", val: String(data.kpis.totalUsers), sub: "Registered profiles" },
                    { label: "Invitations", val: String(data.kpis.totalInvitations), sub: "Saved drafts & live" },
                    { label: "RSVPs", val: String(data.kpis.totalRsvps), sub: `${data.kpis.attendingRsvps} attending` },
                  ].map((card) => (
                    <div key={card.label} className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-4 shadow-xs space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#ab254c]">{card.label}</p>
                      <p className="text-2xl font-serif font-bold text-[#40282a]">{card.val}</p>
                      <p className="text-[11px] text-[#40282a]/60">{card.sub}</p>
                    </div>
                  ))}
                </div>

                {/* 30-day revenue chart */}
                <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-serif font-bold text-[#40282a]">Revenue — Last 30 Days</h2>
                    <span className="text-xs text-[#40282a]/60">Captured Razorpay orders (INR)</span>
                  </div>
                  <div className="h-48 flex items-end gap-1 pt-4">
                    {data.dailySeries.map((day) => {
                      const pct = Math.max(2, Math.round((day.revenue / maxDailyRev) * 100));
                      return (
                        <div key={day.date} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                          <div className="hidden group-hover:block absolute -top-9 bg-[#40282a] text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">
                            {day.date}: {formatInr(day.revenue)} ({day.orders})
                          </div>
                          <div
                            className={`w-full rounded-t-md transition-all ${
                              day.revenue > 0 ? "bg-gradient-to-t from-[#ab254c] to-[#d2b0a6]" : "bg-[#fcecef]"
                            }`}
                            style={{ height: `${day.revenue > 0 ? pct : 4}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-6 shadow-xs space-y-3">
                    <h2 className="text-lg font-serif font-bold text-[#40282a]">Sales by Format</h2>
                    {data.salesByType.length === 0 ? (
                      <p className="text-xs text-[#40282a]/60">No captured sales yet.</p>
                    ) : (
                      data.salesByType.map((s) => (
                        <div key={s.type} className="flex items-center justify-between py-2 border-b border-[#d2b0a6]/15 last:border-0 text-sm">
                          <span className="font-semibold capitalize text-[#40282a]">{s.type}</span>
                          <span className="text-xs text-[#40282a]/65">{s.count} orders</span>
                          <span className="font-bold text-[#ab254c]">{formatInr(s.revenue)}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-6 shadow-xs space-y-3">
                    <h2 className="text-lg font-serif font-bold text-[#40282a]">Top Templates</h2>
                    {data.topTemplates.length === 0 ? (
                      <p className="text-xs text-[#40282a]/60">No template sales yet.</p>
                    ) : (
                      data.topTemplates.map((t) => (
                        <div key={t.name} className="flex items-center justify-between py-2 border-b border-[#d2b0a6]/15 last:border-0 text-sm gap-3">
                          <span className="font-semibold text-[#40282a] truncate">{t.name}</span>
                          <span className="text-xs text-[#40282a]/65 shrink-0">{t.count} sales</span>
                          <span className="font-bold text-[#ab254c] shrink-0">{formatInr(t.revenue)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SALES */}
            {tab === "sales" && (
              <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      type="search"
                      placeholder="Search order ID, payment ID, slug…"
                      value={salesSearch}
                      onChange={(e) => setSalesSearch(e.target.value)}
                      className="w-full sm:w-72 rounded-full border border-[#d2b0a6]/40 bg-[#fffcf8] px-4 py-2 text-xs focus:outline-none focus:border-[#ab254c]"
                    />
                    <select
                      value={salesStatus}
                      onChange={(e) => setSalesStatus(e.target.value)}
                      className="rounded-full border border-[#d2b0a6]/40 bg-[#fffcf8] px-3 py-2 text-xs"
                    >
                      <option value="all">All Statuses</option>
                      <option value="captured">Captured</option>
                      <option value="created">Created</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={exportSalesCsv}
                    className="px-4 py-2 rounded-full bg-[#fcecef] hover:bg-[#ab254c] hover:text-white border border-[#d2b0a6]/40 text-xs font-bold text-[#ab254c] transition-colors"
                  >
                    Export CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#d2b0a6]/30 text-[#ab254c] uppercase tracking-wider">
                        <th className="py-2.5 pr-3">Date</th>
                        <th className="py-2.5 pr-3">Item / Slug</th>
                        <th className="py-2.5 pr-3">Type</th>
                        <th className="py-2.5 pr-3">Amount</th>
                        <th className="py-2.5 pr-3">Order / Payment ID</th>
                        <th className="py-2.5 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-[#40282a]/60">
                            No matching transactions.
                          </td>
                        </tr>
                      ) : (
                        filteredPayments.map((p) => (
                          <tr key={p.id} className="border-b border-[#d2b0a6]/15 hover:bg-[#fffcf8]">
                            <td className="py-3 pr-3 whitespace-nowrap">{formatDate(p.created_at)}</td>
                            <td className="py-3 pr-3 font-medium">
                              <div>{p.item_title || "—"}</div>
                              {p.template_slug && <div className="text-[11px] text-[#ab254c]">{p.template_slug}</div>}
                            </td>
                            <td className="py-3 pr-3 capitalize">{p.item_type}</td>
                            <td className="py-3 pr-3 font-bold">{formatInr(Number(p.amount || 0) / 100)}</td>
                            <td className="py-3 pr-3 font-mono text-[11px] text-[#40282a]/70">
                              <div>{p.razorpay_order_id}</div>
                              {p.razorpay_payment_id && <div>{p.razorpay_payment_id}</div>}
                            </td>
                            <td className="py-3 pr-3">
                              <select
                                value={p.status}
                                onChange={(e) => handleUpdatePaymentStatus(p.id, e.target.value)}
                                className="rounded-lg border border-[#d2b0a6]/40 bg-white px-2 py-1 text-[11px] font-semibold"
                              >
                                <option value="created">created</option>
                                <option value="captured">captured</option>
                                <option value="failed">failed</option>
                                <option value="refunded">refunded</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TEMPLATES */}
            {tab === "templates" && (
              <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold text-[#40282a]">
                    All Templates ({data.templates.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openCreateTemplate}
                    className="px-4 py-2 rounded-full bg-[#ab254c] text-[#fffcf8] text-xs font-bold"
                  >
                    + Add Template
                  </button>
                </div>

                {data.templates.length === 0 ? (
                  <p className="text-xs text-[#40282a]/60 py-8 text-center">
                    No templates yet. Upload one with <code>makemyinvites_uploader.js</code> or click Add Template.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#d2b0a6]/30 text-[#ab254c] uppercase tracking-wider">
                          <th className="py-2.5 pr-3">Template</th>
                          <th className="py-2.5 pr-3">Engine</th>
                          <th className="py-2.5 pr-3">Aspect</th>
                          <th className="py-2.5 pr-3">Price</th>
                          <th className="py-2.5 pr-3">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.templates.map((t) => (
                          <tr key={t.id} className="border-b border-[#d2b0a6]/15 hover:bg-[#fffcf8]">
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-3">
                                {t.thumbnail_url ? (
                                  <Image unoptimized width={48} height={36} src={t.thumbnail_url} alt={t.name} className="w-12 h-9 rounded-lg object-cover border border-[#d2b0a6]/30" />
                                ) : (
                                  <div className="w-12 h-9 rounded-lg bg-[#fcecef] border border-[#d2b0a6]/30" />
                                )}
                                <div>
                                  <div className="font-bold text-[#40282a]">{t.name}</div>
                                  <div className="font-mono text-[11px] text-[#ab254c]">{t.slug}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3">{t.engine}</td>
                            <td className="py-3 pr-3">{t.aspect_ratio}</td>
                            <td className="py-3 pr-3 font-bold">{formatInr(Number(t.price || 0))}</td>
                            <td className="py-3 pr-3">
                              <button
                                type="button"
                                onClick={() => handleToggleTemplate(t)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                  t.is_active !== false
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-gray-200 text-gray-700"
                                }`}
                              >
                                {t.is_active !== false ? "Active" : "Hidden"}
                              </button>
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              <Link
                                href={`/editor/${encodeURIComponent(t.slug)}`}
                                className="text-[#ab254c] font-semibold hover:underline"
                              >
                                Preview
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditTemplate(t)}
                                className="px-2.5 py-1 rounded-lg bg-[#fcecef] border border-[#d2b0a6]/40 font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTemplate(t)}
                                className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* CATEGORIES */}
            {tab === "categories" && (
              <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-5 sm:p-6 shadow-xs space-y-5">
                <form onSubmit={handleAddCategory} className="flex flex-wrap gap-3 items-end">
                  <div className="space-y-1 flex-1 min-w-[200px]">
                    <label className="block text-xs font-bold text-[#ab254c]">Category Name</label>
                    <input
                      type="text"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g. Wedding Videos"
                      className="w-full rounded-xl border border-[#d2b0a6]/40 bg-[#fffcf8] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1 w-28">
                    <label className="block text-xs font-bold text-[#ab254c]">Sort Order</label>
                    <input
                      type="number"
                      value={catOrder}
                      onChange={(e) => setCatOrder(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#d2b0a6]/40 bg-[#fffcf8] px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#ab254c] text-[#fffcf8] text-xs font-bold"
                  >
                    + Add Category
                  </button>
                </form>

                <div className="divide-y divide-[#d2b0a6]/20">
                  {data.categories.length === 0 ? (
                    <p className="text-xs text-[#40282a]/60 py-6 text-center">No categories yet.</p>
                  ) : (
                    data.categories.map((c) => (
                      <div key={c.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <span className="font-semibold text-[#40282a]">{c.name}</span>
                          <span className="ml-2 text-xs font-mono text-[#ab254c]">{c.slug}</span>
                          <span className="ml-2 text-xs text-[#40282a]/50">order: {c.sort_order}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c.id, c.name)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* USERS & INVITATIONS */}
            {tab === "users" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-5 sm:p-6 shadow-xs space-y-3">
                  <h2 className="text-lg font-serif font-bold text-[#40282a]">
                    Users ({data.profiles.length})
                  </h2>
                  <div className="divide-y divide-[#d2b0a6]/15 max-h-[420px] overflow-y-auto">
                    {data.profiles.length === 0 ? (
                      <p className="text-xs text-[#40282a]/60 py-6 text-center">No user profiles yet.</p>
                    ) : (
                      data.profiles.map((u) => (
                        <div key={u.id} className="py-2.5 text-xs">
                          <div className="font-bold text-[#40282a]">{u.full_name || "—"}</div>
                          <div className="text-[#ab254c]">{u.email}</div>
                          <div className="text-[#40282a]/50 font-mono">{u.id} · {formatDate(u.created_at)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#d2b0a6]/30 p-5 sm:p-6 shadow-xs space-y-3">
                  <h2 className="text-lg font-serif font-bold text-[#40282a]">
                    Saved Invitations ({data.invitations.length})
                  </h2>
                  <div className="divide-y divide-[#d2b0a6]/15 max-h-[420px] overflow-y-auto">
                    {data.invitations.length === 0 ? (
                      <p className="text-xs text-[#40282a]/60 py-6 text-center">No invitations created yet.</p>
                    ) : (
                      data.invitations.map((inv) => (
                        <div key={inv.id} className="py-2.5 text-xs flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#40282a]">{inv.title}</div>
                            <div className="text-[#40282a]/60">{formatDate(inv.created_at)}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#fcecef] border border-[#d2b0a6]/40 font-semibold capitalize">
                            {inv.status || "draft"}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create / Edit Template Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTemplate}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#d2b0a6]/40 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-serif font-bold text-[#40282a]">
                {form.id ? "Edit Template" : "New Template"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#40282a]/60 hover:text-[#40282a]">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Slug</label>
                <input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2 font-mono" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Price (INR)</label>
                <input type="number" min={0} step={1} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Category</label>
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2">
                  <option value="">None</option>
                  {(data?.categories || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Engine</label>
                <select value={form.engine} onChange={(e) => setForm({ ...form, engine: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2">
                  <option value="frameflow-html-v1">frameflow-html-v1</option>
                  <option value="frameflow-v1">frameflow-v1</option>
                  <option value="poster">poster</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Aspect Ratio</label>
                <input value={form.aspect_ratio} onChange={(e) => setForm({ ...form, aspect_ratio: e.target.value })} placeholder="9:16" className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">Duration</label>
                <input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="0:15" className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-[#ab254c]">R2 Path</label>
                <input value={form.r2_path} onChange={(e) => setForm({ ...form, r2_path: e.target.value })} placeholder="templates/my-slug" className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2 font-mono" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-[#ab254c]">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-[#ab254c]">Thumbnail URL</label>
                <input value={form.thumbnail_url} onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-[#ab254c]">Preview Video URL</label>
                <input value={form.preview_url} onChange={(e) => setForm({ ...form, preview_url: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-[#ab254c]">Source Manifest URL</label>
                <input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} className="w-full rounded-xl border border-[#d2b0a6]/40 px-3 py-2" />
              </div>
              <label className="flex items-center gap-2 sm:col-span-2 font-semibold">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#ab254c]" />
                Active (visible in public /templates gallery)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-full border border-[#d2b0a6]/40 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingTemplate} className="px-6 py-2 rounded-full bg-[#ab254c] text-[#fffcf8] text-xs font-bold disabled:opacity-60">
                {savingTemplate ? "Saving…" : "Save Template"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
