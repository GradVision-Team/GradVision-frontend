"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  NotebookText,
  Search,
} from "lucide-react";

import { SettingsMenu } from "@/components/settings-menu";
import { cn } from "@/lib/utils";

const mainNavItems = [
  { href: "/my-vision", label: "My Vision", icon: GraduationCap },
  { href: "/dashboard", label: "Dashboard", icon: NotebookText },
  { href: "/explore", label: "Explore", icon: Search },
] as const;

function SidebarNavLink({
  href,
  label,
  icon: Icon,
  isActive,
}: {
  href: string;
  label: string;
  icon: typeof GraduationCap;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-[50px] w-full items-center gap-3 rounded-[12px] border border-[var(--blue)] px-4 font-serif text-[20px] font-bold transition-colors",
        isActive
          ? "bg-[var(--white)]"
          : "bg-transparent hover:bg-[var(--white)]",
      )}
    >
      <Icon className="size-6 shrink-0" strokeWidth={2} aria-hidden />
      {label}
    </Link>
  );
}

function MobileNavLink({
  href,
  label,
  icon: Icon,
  isActive,
}: {
  href: string;
  label: string;
  icon: typeof GraduationCap;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "mx-1 flex flex-1 flex-col items-center justify-center gap-1 rounded-[12px] py-2 font-serif text-sm leading-none font-bold text-[var(--blue)] transition-colors",
        isActive ? "bg-[var(--white)]" : "bg-transparent hover:bg-[var(--white)]",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={2} aria-hidden />
      {label}
    </Link>
  );
}

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <>
      <aside
        className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col self-start border-r border-[var(--blue)] bg-[var(--cream)] px-4 py-6 md:flex"
        aria-label="Application"
      >
        <div className="mb-8 flex items-center gap-2 px-2">
          <Image
            src="/gradvision-logo.svg"
            alt=""
            width={36}
            height={32}
            unoptimized
            className="h-8 w-auto shrink-0"
            aria-hidden
          />
          <span className="font-serif text-[25px] leading-none font-bold text-[var(--blue)]">
            GradVision
          </span>
        </div>

        <nav className="flex flex-col gap-3 pt-[30px]">
          {mainNavItems.map((item) => (
            <SidebarNavLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              isActive={pathname === item.href}
            />
          ))}
        </nav>

        <SettingsMenu variant="sidebar" />
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 flex border-t border-[var(--blue)] bg-[var(--cream)] pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Application"
      >
        {mainNavItems.map((item) => (
          <MobileNavLink
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            isActive={pathname === item.href}
          />
        ))}
        <SettingsMenu variant="mobile" />
      </nav>
    </>
  );
}
