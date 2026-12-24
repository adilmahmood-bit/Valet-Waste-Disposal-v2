"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconChevronDown, IconMenu2, IconX } from "@tabler/icons-react";

type MenuLink = { label: string; href: string };
const row = "block w-full py-3.5 text-left text-lg font-medium hover:text-res-teal";

// Phone and tablet ☰ menu for the residential header, with the service areas folded under one row. Closes when a link is tapped or the page changes.
export default function MobileMenu({ links, areas, moreLinks }: { links: MenuLink[]; areas: MenuLink[]; moreLinks: MenuLink[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const item = (l: MenuLink) => (
    <li key={l.href} className="border-b border-white/10 last:border-0">
      <Link href={l.href} onClick={() => setOpen(false)} className={row}>
        {l.label}
      </Link>
    </li>
  );
  const [shownOn, setShownOn] = useState(path);
  if (shownOn !== path) {
    setShownOn(path);
    setOpen(false);
  }

  return (
    <div className="nav:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="res-mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid place-items-center size-11 rounded-full hover:bg-white/10"
      >
        {open ? <IconX size={26} aria-hidden="true" /> : <IconMenu2 size={26} aria-hidden="true" />}
      </button>
      {open && (
        <nav id="res-mobile-menu" className="absolute inset-x-0 top-full z-50 bg-[#1B4F72] max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t border-white/10 shadow-lg">
          <ul className="px-4 py-2">
            {links.map(item)}
            <li className="border-b border-white/10">
              <details className="group">
                <summary className={`${row} flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden`}>
                  Service Area
                  <IconChevronDown size={20} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                </summary>
                <ul className="grid grid-cols-2 gap-x-4 pb-3">
                  {areas.map((l, i) => (
                    <li key={l.href} className={i === 0 ? "col-span-2" : ""}>
                      <Link href={l.href} onClick={() => setOpen(false)} className={`block py-2.5 hover:text-res-teal ${i === 0 ? "font-semibold" : "text-white/85"}`}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
            {moreLinks.map(item)}
          </ul>
        </nav>
      )}
    </div>
  );
}
