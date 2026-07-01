export default function Navbar() {
  return (
    <header
      className="
        w-full h-16 
        bg-white dark:bg-gray-900
        border-b border-gray-200 dark:border-gray-700
        flex items-center justify-center
        px-6 shadow-sm dark:shadow-gray-800
        sticky top-0 z-10
      "
    >
      <h1
        className="
          text-xl font-bold tracking-tight 
          text-gray-900 dark:text-gray-100
        "
      >
        Energy Consumption Predictor
      </h1>
    </header>
  );
}
