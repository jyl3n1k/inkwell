import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth-context";

export function NavBar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const links = user
    ? [{ to: "/", label: "Feed" }, { to: "/write", label: "Write" }]
    : [{ to: "/", label: "Feed" }, { to: "/login", label: "Log in" }, { to: "/register", label: "Register" }];

  return (
    <nav aria-label="Main navigation"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
      <Link to="/" className="flex min-h-[44px] shrink-0 items-center gap-2 text-lg font-bold">
        <img src="/inkwell.svg" alt="" width="28" height="28" />
        <span>Inkwell</span>
      </Link>
      <div className="flex flex-wrap items-center gap-1 lg:gap-4">
        {links.map(({ to, label }) => (
          <NavLink key={to} to={to} end={to === "/"}
            className={({ isActive }) =>
              `flex min-h-[44px] min-w-[44px] items-center justify-center rounded px-2 ${
                isActive ? "font-semibold text-indigo-600" : "text-gray-600"
              }`}>
            {label}
          </NavLink>
        ))}
        {user && <>
          <span className="max-w-full text-sm text-gray-600 [overflow-wrap:anywhere]">Signed in as {user.displayName}</span>
          <button type="button" className="min-h-[44px] rounded px-2 text-indigo-600"
            onClick={() => { signOut(); navigate("/"); }}>Log out</button>
        </>}
      </div>
    </nav>
  );
}
