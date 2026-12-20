import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { adminDb, user } = auth;

  try {
    const [
      paymentsRes,
      templatesRes,
      categoriesRes,
      profilesRes,
      invitationsRes,
      rsvpsRes,
    ] = await Promise.all([
      adminDb
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      adminDb
        .from("templates")
        .select("*")
        .order("created_at", { ascending: false }),
      adminDb
        .from("template_categories")
        .select("*")
        .order("sort_order", { ascending: true }),
      adminDb
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      adminDb
        .from("user_invitations")
        .select("id, user_id, template_id, title, status, custom_domain, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(500),
      adminDb.from("rsvps").select("id, invitation_id, attending, plus_ones"),
    ]);

    const payments = paymentsRes.data || [];
    const templates = templatesRes.data || [];
    const categories = categoriesRes.data || [];
    const profiles = profilesRes.data || [];
    const invitations = invitationsRes.data || [];
    const rsvps = rsvpsRes.data || [];

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    let totalRevenuePaise = 0;
    let todayRevenuePaise = 0;
    let revenue7dPaise = 0;
    let revenue30dPaise = 0;
    let capturedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;

    const byType: Record<string, { count: number; revenuePaise: number }> = {};
    const byTemplate: Record<string, { count: number; revenuePaise: number }> = {};

    // Build 30-day revenue series
    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now - i * dayMs);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, revenue: 0, orders: 0 });
    }

    for (const p of payments) {
      const amt = Number(p.amount || 0);
      const ts = new Date(p.created_at).getTime();
      const dayKey = new Date(p.created_at).toISOString().slice(0, 10);

      if (p.status === "captured") {
        capturedCount++;
        totalRevenuePaise += amt;
        if (ts >= startOfToday.getTime()) todayRevenuePaise += amt;
        if (ts >= now - 7 * dayMs) revenue7dPaise += amt;
        if (ts >= now - 30 * dayMs) revenue30dPaise += amt;

        const tKey = p.item_type || "other";
        if (!byType[tKey]) byType[tKey] = { count: 0, revenuePaise: 0 };
        byType[tKey].count += 1;
        byType[tKey].revenuePaise += amt;

        const sKey = p.template_slug || p.item_title || "unknown";
        if (!byTemplate[sKey]) byTemplate[sKey] = { count: 0, revenuePaise: 0 };
        byTemplate[sKey].count += 1;
        byTemplate[sKey].revenuePaise += amt;

        const bucket = dailyMap.get(dayKey);
        if (bucket) {
          bucket.revenue += amt / 100;
          bucket.orders += 1;
        }
      } else if (p.status === "failed") {
        failedCount++;
      } else {
        pendingCount++;
      }
    }

    const totalOrders = payments.length;
    const conversionRate =
      totalOrders > 0 ? Math.round((capturedCount / totalOrders) * 1000) / 10 : 0;

    const activeTemplates = templates.filter((t) => t.is_active !== false).length;
    const attendingRsvps = rsvps.filter((r) => r.attending).length;

    const topTemplates = Object.entries(byTemplate)
      .map(([name, stats]) => ({
        name,
        count: stats.count,
        revenue: stats.revenuePaise / 100,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const salesByType = Object.entries(byType).map(([type, stats]) => ({
      type,
      count: stats.count,
      revenue: stats.revenuePaise / 100,
    }));

    return NextResponse.json({
      admin: { id: user.id, email: user.email },
      kpis: {
        totalRevenue: totalRevenuePaise / 100,
        todayRevenue: todayRevenuePaise / 100,
        revenue7d: revenue7dPaise / 100,
        revenue30d: revenue30dPaise / 100,
        totalOrders,
        capturedCount,
        pendingCount,
        failedCount,
        conversionRate,
        avgOrderValue:
          capturedCount > 0
            ? Math.round(totalRevenuePaise / capturedCount) / 100
            : 0,
        totalTemplates: templates.length,
        activeTemplates,
        totalUsers: profiles.length,
        totalInvitations: invitations.length,
        totalRsvps: rsvps.length,
        attendingRsvps,
      },
      dailySeries: Array.from(dailyMap.values()),
      salesByType,
      topTemplates,
      payments,
      templates,
      categories,
      profiles,
      invitations,
    });
  } catch (err: unknown) {
    console.error("Admin overview error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load analytics" },
      { status: 500 }
    );
  }
}
