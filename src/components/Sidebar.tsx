import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface Tab {
  id: string;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
}

interface SidebarProps {
  tabs: Tab[];
  activeTab: string;
  setActiveTab: (id: string) => void;
}

export function Sidebar({ tabs, activeTab, setActiveTab }: SidebarProps) {
  return (
    <aside className="w-72 border-r border-[#141414] flex flex-col h-full bg-[#E4E3E0] z-10">
      <div className="p-8 pb-12">
        <div className="w-12 h-12 bg-[#141414] rounded-sm flex items-center justify-center text-white font-serif italic text-2xl mb-4">
          T
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">System Architecture</p>
          <div className="h-0.5 bg-[#141414] w-8" />
        </div>
      </div>

      <nav className="flex-1 px-4">
        <ul className="space-y-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <li key={tab.id}>
                <button
                  disabled={tab.disabled}
                  onClick={() => setActiveTab(tab.id)}
                  className={twMerge(
                    clsx(
                      "group w-full flex items-center space-x-4 p-3 rounded-none transition-all duration-200",
                      isActive 
                        ? "bg-[#141414] text-[#E4E3E0]" 
                        : "hover:bg-[#141414]/5 text-[#141414]",
                      tab.disabled && "opacity-30 cursor-not-allowed grayscale"
                    )
                  )}
                >
                  <Icon className={clsx("w-5 h-5", isActive ? "text-white" : "text-[#141414]")} />
                  <span className="font-mono text-xs uppercase tracking-wider font-medium">
                    {tab.label}
                  </span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-8 border-t border-[#141414]">
        <div className="flex items-center space-x-2 text-[10px] font-mono opacity-50 uppercase tracking-tight">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span>Local Engine Active</span>
        </div>
      </div>
    </aside>
  );
}
