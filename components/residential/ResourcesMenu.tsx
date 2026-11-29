"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconChevronDown } from "@tabler/icons-react";

// Desktop "Resources" dropdown in the residential header. Opens on hover, click or tap (iPads and
// Safari don't focus buttons on click, so hover/focus alone isn't enough). Closes on Escape, on a
// click outside, or when a link is picked.
export default function ResourcesMenu({ links }: { links: { label: string; href: string }[] }) {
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
        aria-controls="res-resources-menu"
        onClick={() => (hovered.current ? setOpen(true) : setOpen((o) => !o))}
        className={`inline-flex items-center gap-1 transition-colors hover:text-res-teal ${open ? "text-res-teal" : ""}`}
      >
        Resources
        <IconChevronDown size={14} stroke={2.5} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        // pt-3 bridges the gap under the button so the menu stays open while the mouse moves down.
        <div id="res-resources-menu" className="absolute right-0 top-full z-50 pt-3">
          <ul className="min-w-52 rounded-xl bg-white text-res-navy shadow-lg ring-1 ring-black/5 py-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block px-4 py-2.5 hover:bg-res-mist hover:text-res-teal-dark">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
