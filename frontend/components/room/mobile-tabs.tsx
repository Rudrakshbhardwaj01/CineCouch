"use client";

type MobileTab = "video" | "chat" | "people";

type MobileTabsProps = {
  active: MobileTab;
  onChange: (tab: MobileTab) => void;
  unreadChat?: number;
};

export function MobileTabs({ active, onChange, unreadChat = 0 }: MobileTabsProps) {
  const tabs: { id: MobileTab; label: string; badge?: number }[] = [
    { id: "video", label: "VIDEO" },
    { id: "chat", label: "CHAT", badge: unreadChat },
    { id: "people", label: "PEOPLE" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-white bg-black lg:hidden">
      <div className="flex">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative flex flex-1 flex-col items-center border-r-2 border-white/15 py-3.5 font-brutal text-xs last:border-r-0 ${
              active === tab.id
                ? "bg-white text-black"
                : "bg-black text-muted"
            }`}
          >
            {tab.label}
            {tab.badge && tab.badge > 0 && active !== "chat" ? (
              <span className="absolute right-1/4 top-2 flex h-4 min-w-4 items-center justify-center border border-black bg-white px-1 font-mono text-[9px] font-bold text-black">
                {tab.badge > 9 ? "9+" : tab.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </nav>
  );
}

export type { MobileTab };
