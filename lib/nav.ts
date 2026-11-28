import {
  BarChart3,
  BookOpen,
  Home,
  MapIcon,
  PenTool,
  RotateCcw,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/roadmap", label: "Roadmap", icon: MapIcon },
  { href: "/practice", label: "Practice", icon: PenTool },
  { href: "/revision", label: "Revision", icon: RotateCcw },
  { href: "/progress", label: "Progress", icon: BarChart3 },
  { href: "/glossary", label: "Glossary", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
