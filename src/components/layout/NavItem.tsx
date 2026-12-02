import Link from "next/link";
import type { ReactNode } from "react";

export default function NavItem({ href, icon, label, active }: { href: string; icon: ReactNode; label: string; active: boolean }) {
  return (
    <Link href={href} className={`nav-item ${active ? "active" : ""}`}>
      {icon}
      <span>{label}</span>
    </Link>
  );
}
