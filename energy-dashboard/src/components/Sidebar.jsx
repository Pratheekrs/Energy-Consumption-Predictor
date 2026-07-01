import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Clock,
  History,
  Settings,
  Zap,
} from "lucide-react";

export default function Sidebar() {
  const baseLink =
    "flex items-center gap-3 px-4 py-2 rounded-md text-[15px] font-medium transition-all";

  const activeClass =
    "bg-purple-600/15 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300 border-r-4 border-purple-600 dark:border-purple-400";

  const inactiveClass =
    "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white";

  return (
    <aside
      className="
        fixed left-0 top-0 h-full w-64
        bg-white dark:bg-gray-900
        border-r border-gray-200 dark:border-gray-700
        shadow-xl dark:shadow-gray-800
        flex flex-col
      "
    >
      {/* Logo / Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-extrabold leading-tight">
          <span className="text-purple-600 dark:text-purple-400">⚡</span>{" "}
          <span className="text-gray-900 dark:text-gray-100">Energy</span>
          <br />
          <span className="text-gray-900 dark:text-gray-100">Dashboard</span>
        </h1>
      </div>

      {/* Nav Section */}
      <nav className="flex flex-col gap-1 p-4">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 px-2 uppercase tracking-wide mb-2">
          Main Menu
        </span>

        <NavLink
          to="/"
          className={({ isActive }) =>
            `${baseLink} ${isActive ? activeClass : inactiveClass}`
          }
        >
          <BarChart3 size={18} />
          Dashboard
        </NavLink>

        <NavLink
          to="/predictions"
          className={({ isActive }) =>
            `${baseLink} ${isActive ? activeClass : inactiveClass}`
          }
        >
          <Clock size={18} />
          Predictions
        </NavLink>

        <NavLink
          to="/device-estimator"
          className={({ isActive }) =>
            `${baseLink} ${isActive ? activeClass : inactiveClass}`
          }
        >
          <Zap size={18} />
          Device Estimator
        </NavLink>

        <NavLink
          to="/history"
          className={({ isActive }) =>
            `${baseLink} ${isActive ? activeClass : inactiveClass}`
          }
        >
          <History size={18} />
          History
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `${baseLink} ${isActive ? activeClass : inactiveClass}`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>
      </nav>

      {/* Footer */}
      <div className="mt-auto p-4 text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700">
        Version 1.0 • © {new Date().getFullYear()}
      </div>
    </aside>
  );
}
