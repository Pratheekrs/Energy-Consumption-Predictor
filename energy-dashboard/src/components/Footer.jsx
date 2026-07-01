// src/components/Footer.jsx
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-6 p-6 text-center bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <span className="text-yellow-400">⚡</span>
          <span className="text-gray-800 dark:text-gray-200">Energy Dashboard</span>
        </div>

        <div className="flex gap-6 text-sm">
          <a href="#/" className="hover:text-purple-500 dark:hover:text-purple-400">Dashboard</a>
          <a href="#/predictions" className="hover:text-purple-500 dark:hover:text-purple-400">Predictions</a>
          <a href="#/settings" className="hover:text-purple-500 dark:hover:text-purple-400">Settings</a>
        </div>

        <div className="text-sm">© {year} Energy Dashboard — All rights reserved</div>
      </div>
    </footer>
  );
}
