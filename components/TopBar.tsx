"use client";

type TabType = "create" | "history";

interface Props {
  activeTab: TabType;
  onSelect: (tab: TabType) => void;
  userEmail?: string | null;
  onLogout?: () => void;
}

export default function TopBar({
  activeTab,
  onSelect,
  userEmail,
  onLogout,
}: Props) {
  const baseBtnClasses =
    "px-4 py-2 rounded-lg transition-all duration-200 font-semibold";

  return (
    <nav className="fixed top-0 left-0 w-full bg-white/100 backdrop-blur-md shadow-md z-50 flex items-center justify-between px-6 h-16">
      <div className="flex items-center gap-4">
        <img src="/nexayra.png" className="h-10 w-auto" alt="Nexayra Logo" />
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={() => onSelect("create")}
          className={`${baseBtnClasses} ${
            activeTab === "create"
              ? "bg-[#1c2143] text-white shadow-lg"
              : "text-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md"
          }`}
        >
          Create
        </button>

        <button
          onClick={() => onSelect("history")}
          className={`${baseBtnClasses} ${
            activeTab === "history"
              ? "bg-[#1c2143] text-white shadow-lg"
              : "text-[#1c2143] hover:text-yellow-500 hover:scale-105 hover:shadow-md"
          }`}
        >
          History
        </button>

        <div className="text-sm text-[#1c2143] hidden md:block">
          {userEmail || ""}
        </div>

        <button
          onClick={onLogout}
          className="px-4 py-2 rounded-lg font-semibold bg-red-600 text-white hover:bg-red-700 transition-all duration-200"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}