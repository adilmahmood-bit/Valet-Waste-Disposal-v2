"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconChevronDown } from "@tabler/icons-react";

// Desktop dropdowns ("Service Area", "Resources") in the residential header. Opens on hover, click or tap (iPads and
// Safari don't focus buttons on click, so hover/focus alone isn't enough). Closes on Escape, on a
// click outside, or when a link is picked. The links are always in the page (hidden while closed) so
// search engines can follow them.
type MenuLink = { label: string; href: string };

// `lead` is an optional highlighted link above the list. `wide` lays a long list out in two columns.
export default function HeaderMenu({ label, id, links, lead, wide = false }: { label: string; id: string; links: MenuLink[]; lead?: MenuLink; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // True while the mouse is over the menu. The hover already opened it, so a click there must not
  // toggle it shut. (Touch taps also fire mouseenter first, so a tap opens it too.)
  const hovered = useRef(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        hovered.current = true;
        setOpen(true);
      }}
      onMouseLeave={() => {
        hovered.current = false;
        setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (hovered.current ? setOpen(true) : setOpen((o) => !o))}
        className={`inline-flex items-center gap-1 transition-colors hover:text-res-teal ${open ? "text-res-teal" : ""}`}
      >
        {label}
        <IconChevronDown size={14} stroke={2.5} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {/* pt-3 bridges the gap under the button so the menu stays open while the mouse moves down. */}
      <div id={id} className={`absolute right-0 top-full z-50 pt-3 ${open ? "" : "hidden"}`}>
        <div className="rounded-xl bg-white text-res-navy shadow-lg ring-1 ring-black/5 py-2">
          {lead && (
            <Link href={lead.href} onClick={() => setOpen(false)} className="mb-1 block border-b border-slate-200 px-4 pb-3 pt-2 font-semibold text-res-teal-dark hover:text-res-navy">
              {lead.label}
            </Link>
          )}
          <ul className={wide ? "grid w-96 grid-cols-2" : "min-w-52"}>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block px-4 py-2.5 hover:bg-res-mist hover:text-res-teal-dark">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
