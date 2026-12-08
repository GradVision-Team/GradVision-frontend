import Image from "next/image";
import Link from "next/link";

import { inter } from "@/lib/fonts";
import { cn } from "@/lib/utils";

type FooterLink = { href: string; label: string };
type FooterColumn = { title: string; links: FooterLink[] };

const GET_STARTED: FooterColumn = {
  title: "Get started",
  links: [
    { href: "/signup", label: "Create an account" },
    { href: "/login", label: "Login" },
  ],
};

const LEARN_MORE: FooterColumn = {
  title: "Learn more",
  links: [
    { href: "/", label: "Home" },
    { href: "/#features", label: "Features" },
    { href: "/#how-it-works", label: "How it works" },
  ],
};

const YOUR_GRADVISION: FooterColumn = {
  title: "Your GradVision",
  links: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/explore", label: "Explore programs" },
    { href: "/my-vision", label: "My Vision" },
  ],
};

const linkClassName =
  "rounded-sm text-[var(--cream)] hover:text-[var(--gold)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]";

type SiteFooterProps = {
  /**
   * `public` (default): homepage, login, sign up and other pages for visitors.
   * `app`: pages for signed-in users, so the sign up and login links are left out.
   */
  variant?: "public" | "app";
};

/** Footer shown at the bottom of every page, with links to the rest of the site. */
export function SiteFooter({ variant = "public" }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const columns =
    variant === "app"
      ? [LEARN_MORE, YOUR_GRADVISION]
      : [GET_STARTED, LEARN_MORE, YOUR_GRADVISION];

  return (
    <footer
      className={cn(
        inter.variable,
        "bg-[var(--blue)] font-[family-name:var(--font-inter)] text-[var(--cream)]",
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-3">
          <Link
            href="/"
            className={`${linkClassName} flex items-center gap-3 self-start`}
          >
            <Image
              src="/gradvision-logo.svg"
              alt=""
              width={36}
              height={32}
              unoptimized
              className="h-8 w-auto shrink-0 brightness-0 invert"
              aria-hidden
            />
            <span className="font-serif text-3xl leading-none font-bold">
              GradVision
            </span>
          </Link>
          <p className="text-sm leading-relaxed opacity-90">
            Explore graduate programs, save the ones you like, and track every
            application in one place.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className={cn(
            "grid grid-cols-2 gap-8",
            variant === "public" && "sm:grid-cols-3",
          )}
        >
          {columns.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold tracking-wide text-[var(--gold)] uppercase">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-2 text-sm">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClassName}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-[color-mix(in_srgb,var(--cream)_25%,transparent)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs opacity-90 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {year} GradVision · COMPE 561, San Diego State University</p>
          {/* A bare "#" link scrolls to the top of any page. */}
          <a href="#" className={linkClassName}>
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
