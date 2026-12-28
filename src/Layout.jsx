import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./auth";

const links = {
  SUPER_ADMIN: [["/dashboard", "Dashboard"], ["/admin/saccos", "Saccos"], ["/admin/invites", "Manager invites"]],
  SACCO_MANAGER: [["/dashboard", "Dashboard"], ["/sacco/kyc", "Sacco KYC"], ["/sacco/invites", "Invites"], ["/sacco/members", "Members"]],
  MEMBER: [["/dashboard", "Dashboard"], ["/member/kyc", "My KYC"]],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="mx-auto max-w-6xl p-3 pb-28 sm:p-6 sm:pb-28 lg:pb-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-3">
        <span className="rounded-2xl bg-paper px-4 py-3 font-semibold">Upperfirms</span>
        <nav aria-label="Main" className="hidden gap-2 lg:flex">
          {links[user.role].map(([to, text]) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `whitespace-nowrap rounded-full px-5 py-3 text-sm font-medium transition ${isActive ? "bg-ink text-white" : "bg-paper hover:bg-line"}`}>{text}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/account" aria-label="Account" title="Account"
            className="grid size-11 place-items-center rounded-full bg-leaf font-semibold text-white">{user.firstName?.[0] ?? "A"}</Link>
          <button onClick={logout} className="rounded-full bg-paper px-4 py-3 text-sm font-medium hover:bg-line">Sign out</button>
        </div>
      </header>
      <main key={pathname} className={`enter mt-6 ${pathname === "/dashboard" ? "" : "panel mx-auto max-w-3xl"}`}><Outlet /></main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 flex justify-around gap-1 border-t border-line bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        {links[user.role].map(([to, text]) => (
          <NavLink key={to} to={to} className={({ isActive }) =>
            `flex min-h-11 flex-1 items-center justify-center rounded-2xl px-2 text-center text-xs font-medium ${isActive ? "bg-ink text-white" : "text-gray-600"}`}>{text}</NavLink>
        ))}
      </nav>
    </div>
  );
}

export function Only({ role, children }) {
  return useAuth().user.role === role ? children : <Navigate to="/dashboard" replace />;
}
