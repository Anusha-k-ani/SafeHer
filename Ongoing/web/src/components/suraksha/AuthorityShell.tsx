"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState, Suspense } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Download,
  HelpCircle,
  History,
  LayoutDashboard,
  Leaf,
  Lightbulb,
  Map,
  MapPinned,
  Menu,
  Radar,
  Route,
  Settings,
  Shield,
  Siren,
  Users,
  X,
} from "lucide-react";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { Logo } from "@/components/brand/Logo";
import { OpsToastHost } from "@/components/suraksha/OpsToast";
import { isSupabaseConfigured } from "@/lib/supabase-config";
import { cn } from "@/lib/utils";

function LiveOpsBadge() {
  const live = isSupabaseConfigured();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide",
        live
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
          : "border-amber-400/30 bg-amber-400/10 text-amber-100",
      )}
      title={live ? "Supabase Realtime available; boards also poll as backup" : "Polling mode — set Supabase anon URL for Realtime"}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", live ? "animate-pulse bg-emerald-400" : "animate-pulse bg-amber-300")} />
      {live ? "Live" : "Polling"}
    </span>
  );
}

type Role = "supervisor" | "reviewer" | "admin" | "patrol" | "municipal";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

function navFor(role: Role): NavItem[] {
  if (role === "patrol") {
    return [
      { href: "/authority/my-tasks", label: "Assignments", icon: Route },
      { href: "/authority/map", label: "Safety Map", icon: Map },
      { href: "/authority/notifications", label: "Notifications", icon: Bell },
      { href: "/authority/help", label: "Help", icon: HelpCircle },
    ];
  }
  if (role === "municipal") {
    return [
      { href: "/authority/municipal", label: "Assignments", icon: Lightbulb },
      { href: "/authority/lights", label: "Infrastructure", icon: Lightbulb },
      { href: "/authority/map", label: "Safety Map", icon: Map },
      { href: "/authority/notifications", label: "Notifications", icon: Bell },
      { href: "/authority/help", label: "Help", icon: HelpCircle },
    ];
  }

  const items: NavItem[] = [
    { href: "/authority", label: "Dashboard", icon: LayoutDashboard },
    { href: "/authority/incidents", label: "Reports", icon: ClipboardList },
    { href: "/authority/alerts?view=sos", label: "Emergency Reports", icon: Siren },
    { href: "/authority/map", label: "Safety Map", icon: Map },
    { href: "/authority/alerts?view=risk", label: "Risk Alerts", icon: AlertTriangle },
  ];

  if (role === "supervisor" || role === "admin") {
    items.push({ href: "/authority/patrol", label: "Assignments", icon: Route });
  }

  items.push(
    { href: "/authority/notifications", label: "Notifications", icon: Bell },
    { href: "/authority/intelligence", label: "Analytics", icon: Radar },
    { href: "/authority/exports", label: "Exports", icon: Download },
    { href: "/authority/districts", label: "Districts", icon: MapPinned },
    { href: "/authority/lights", label: "Infrastructure", icon: Lightbulb },
    { href: "/authority/coverage", label: "Environmental", icon: Leaf },
    { href: "/authority/quality", label: "Data quality", icon: Database },
  );

  if (role === "supervisor" || role === "admin") {
    items.push({ href: "/authority/audit", label: "Audit logs", icon: History });
  }
  if (role === "admin") {
    items.push({ href: "/authority/data", label: "Admin Control", icon: Shield });
    items.push({ href: "/authority/accounts", label: "Accounts & Units", icon: Users });
    items.push({ href: "/authority/municipal", label: "Municipal work", icon: Lightbulb });
    items.push({ href: "/authority/my-tasks", label: "My tasks", icon: Activity });
  }

  items.push(
    { href: "/authority/settings", label: "Settings", icon: Settings },
    { href: "/authority/help", label: "Help", icon: HelpCircle },
  );

  return items;
}

const TITLES: Record<string, { title: string; description: string }> = {
  "/authority": {
    title: "Dashboard",
    description: "See what needs attention today — emergencies, reports waiting for review, and safety hotspots.",
  },
  "/authority/incidents": {
    title: "Reports",
    description: "Review citizen incident submissions and update their status. This does not replace calling 112.",
  },
  "/authority/map": {
    title: "Safety Map",
    description: "View reports, verified incidents, safety hotspots, and streetlights on the map.",
  },
  "/authority/intelligence": {
    title: "Analytics",
    description: "Areas with verified reports that may need closer attention. Empty areas are not marked safe.",
  },
  "/authority/alerts": {
    title: "Risk Alerts & Emergency Reports",
    description: "Risk Alerts highlight areas of concern. Emergency reports are separate in-app SOS records.",
  },
  "/authority/patrol": {
    title: "Assignments",
    description: "Assign in-app patrol tasks to available units. This does not radio a vehicle or call 112.",
  },
  "/authority/exports": {
    title: "Exports",
    description: "Download activity summaries that are available for your role.",
  },
  "/authority/districts": {
    title: "Districts",
    description: "District-level activity from available reports and analysis.",
  },
  "/authority/lights": {
    title: "Infrastructure",
    description: "Streetlight and related infrastructure reports.",
  },
  "/authority/coverage": {
    title: "Environmental",
    description: "Environmental and street-context information where available.",
  },
  "/authority/quality": {
    title: "Data quality",
    description: "How complete recent safety updates are. Missing reports do not mean an area is safe.",
  },
  "/authority/audit": {
    title: "Audit logs",
    description: "Recent authority actions recorded in SurakshaSetu.",
  },
  "/authority/data": {
    title: "Admin Control",
    description: "Platform ops: analysis refresh, Postgres import, exports, demo reset, and mode status.",
  },
  "/authority/accounts": {
    title: "Accounts & Units",
    description: "Manage authority roles and patrol units for SurakshaSetu (in-app only).",
  },
  "/authority/notifications": {
    title: "Notifications",
    description: "In-app notices for reports, SOS, assignments, and infrastructure — not SMS or calls.",
  },
  "/authority/municipal": {
    title: "Municipal work",
    description: "Streetlight repair workflow for municipal officers. In-app status only.",
  },
  "/authority/my-tasks": {
    title: "My tasks",
    description: "In-app patrol tasks assigned to units. Not a radio dispatch confirmation.",
  },
  "/authority/settings": {
    title: "Settings",
    description: "Account and workspace information.",
  },
  "/authority/help": {
    title: "Help",
    description: "Short guidance for reviewing reports, emergencies, Risk Alerts, and the Safety Map.",
  },
};

function pathMatches(href: string, pathname: string, view: string | null): boolean {
  const [base, query] = href.split("?");
  if (base === "/authority") return pathname === "/authority";
  if (!pathname.startsWith(base) && pathname !== base) return false;
  if (!query) {
    if (base === "/authority/alerts") return pathname.startsWith("/authority/alerts") && !view;
    return pathname === base || pathname.startsWith(`${base}/`);
  }
  const want = new URLSearchParams(query).get("view");
  return pathname.startsWith("/authority/alerts") && view === want;
}

function AuthorityShellInner({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = useMemo(() => navFor(role), [role]);

  const meta = useMemo(() => {
    if (pathname.startsWith("/authority/alerts")) {
      if (view === "sos") {
        return {
          title: "Emergency Reports",
          description: "In-app emergency submissions from citizens. Acknowledge, assign, or resolve here. This does not dispatch police.",
        };
      }
      if (view === "risk") {
        return {
          title: "Risk Alerts",
          description: "Areas with concentrated verified reports that may need attention.",
        };
      }
    }
    const hit = Object.keys(TITLES)
      .sort((a, b) => b.length - a.length)
      .find((key) => pathname === key || (key !== "/authority" && pathname.startsWith(key)));
    return hit ? TITLES[hit] : { title: "Authority workspace", description: "SurakshaSetu for authorised officers" };
  }, [pathname, view]);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3" aria-label="Authority">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathMatches(href, pathname, view);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              active
                ? "bg-indigo-600 text-white shadow-sm shadow-indigo-900/20"
                : "text-white/75 hover:bg-white/10 hover:text-white",
              collapsed && "justify-center px-2",
            )}
            title={label}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {!collapsed ? <span className="truncate">{label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-full bg-[var(--background)]">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-white/10 bg-[var(--navy)] text-white transition-[width] lg:flex",
          collapsed ? "w-[72px]" : "w-[260px]",
        )}
      >
        <div className={cn("flex items-center gap-2 border-b border-white/10 px-3 py-4", collapsed && "justify-center")}>
          {!collapsed ? <Logo href="/authority" tone="dark" /> : <Siren className="h-5 w-5 text-teal-300" />}
        </div>
        {nav}
        <button
          type="button"
          className="m-2 flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-white/70 hover:bg-white/10"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed ? "Collapse" : null}
        </button>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-[var(--navy)] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <Logo href="/authority" tone="dark" />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white/90 backdrop-blur-md">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">SurakshaSetu Authority</p>
                <LiveOpsBadge />
              </div>
              <h1 className="truncate text-lg font-bold text-[var(--navy)] sm:text-xl">{meta.title}</h1>
            </div>
            <Link
              href="/authority/notifications"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--background)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <AccountMenu />
          </div>
          <p className="border-t border-[var(--border)] px-4 py-2 text-xs text-[var(--muted)] sm:px-6">{meta.description}</p>
        </header>
        <main className="flex-1">{children}</main>
        <OpsToastHost />
      </div>
    </div>
  );
}

export function AuthorityShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--muted)]">Loading workspace…</div>}>
      <AuthorityShellInner role={role}>{children}</AuthorityShellInner>
    </Suspense>
  );
}
