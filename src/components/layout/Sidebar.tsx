"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  Brain,
  Settings,
  FileText,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

interface NavItem {
  label: string;
  href?: string;
  icon: React.ReactNode;
  children?: { label: string; href: string }[];
}

const navItems: NavItem[] = [
  {
    label: "대시보드",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    label: "데이터 업로드",
    href: "/upload",
    icon: <Upload className="h-5 w-5" />,
  },
  {
    label: "AI 매칭 검수",
    href: "/matching",
    icon: <Brain className="h-5 w-5" />,
  },
  {
    label: "설정",
    icon: <Settings className="h-5 w-5" />,
    children: [
      { label: "SKU 마스터", href: "/settings/sku" },
      { label: "채널 수수료", href: "/settings/channels" },
      { label: "광고비 관리", href: "/settings/advertising" },
    ],
  },
  {
    label: "보고서",
    href: "/reports",
    icon: <FileText className="h-5 w-5" />,
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = useState(
    pathname.startsWith("/settings")
  );

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="flex flex-col w-60 min-h-screen bg-[#1e293b] text-white shrink-0">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-white/10">
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-sm font-bold">
          P
        </div>
        <span className="text-lg font-bold tracking-tight">ProfitLens</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          if (item.children) {
            return (
              <div key={item.label}>
                <button
                  onClick={() => setSettingsOpen((v) => !v)}
                  className={`flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-white/10 ${
                    pathname.startsWith("/settings")
                      ? "bg-white/10 text-white"
                      : "text-gray-300"
                  }`}
                >
                  {item.icon}
                  <span className="flex-1 text-left">{item.label}</span>
                  {settingsOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {settingsOpen && (
                  <div className="ml-5 mt-1 space-y-0.5 border-l border-white/10 pl-4">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-white/10 ${
                          isActive(child.href)
                            ? "text-white font-medium bg-white/5"
                            : "text-gray-400"
                        }`}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href!}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-white/10 ${
                isActive(item.href!)
                  ? "bg-white/10 text-white"
                  : "text-gray-300"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
