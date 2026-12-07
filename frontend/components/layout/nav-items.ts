import {
  BookOpen,
  ClipboardList,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Sparkles,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/courses", label: "Mata Kuliah", icon: BookOpen },
  { href: "/files", label: "Semua Berkas", icon: FolderOpen },
  { href: "/uploads", label: "Upload Center", icon: UploadCloud },
  { href: "/smart-organizer", label: "Smart Organizer", icon: Sparkles },
  { href: "/assignments", label: "Tugas", icon: ClipboardList },
  { href: "/study-tools", label: "Study Assistant", icon: GraduationCap },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function pageTitleFor(pathname: string): string {
  const match = navItems.find((item) => isNavItemActive(pathname, item.href));
  if (match) {
    return match.label;
  }
  if (pathname.startsWith("/search")) {
    return "Pencarian";
  }
  return "CampusVault";
}
