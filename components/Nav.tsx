"use client";
import { useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { DOORSTEP } from "@/lib/sites";

// Valet Waste Disposal header (valetwastedisposal.com): navy top bar with the phone number, then the
// logo, section links and the pad walk button. From the December 2026 homepage redesign.
const PHONE = "619-324-8875";

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Section links point at the homepage, so they also work from /blog and /privacy.
  const home = pathname === "/" ? "" : "/";
  const links = [
    { label: "How it works", href: `${home}#how-it-works` },
    { label: "Nightly report", href: `${home}#report` },
    { label: "The app", href: `${home}#app` },
    { label: "Why us", href: `${home}#why-us` },
    { label: "FAQ", href: `${home}#faq` },
    { label: "Blog", href: "/blog" },
    { label: "For homes", href: DOORSTEP },
  ];

  return (
    <>
      <div className="flex flex-wrap justify-between gap-3 bg-[#0B2A40] px-[max(5vw,16px)] py-2 text-[13px] text-[#cfe3ea] md:text-sm">
        <span>
          Call or text: <a href="tel:+16193248875" className="font-bold text-white">{PHONE}</a>
        </span>
        <span className="hidden sm:inline">Greystar NetVendor compliant · SCRHA 2026 member</span>
      </div>
      <nav className="sticky top-0 z-50 border-b border-[#dfe7ec] bg-[#eef5f9]">
        <div className="flex items-center gap-7 px-[max(5vw,16px)] py-2.5">
          <a href={`${home}#hero`} className="shrink-0">
            {/* Through the image optimizer, so phones get a small copy instead of the 278x400 PNG. */}
            <Image src="/logo/vwd-logo-navy.png" alt="Valet Waste Disposal" width={278} height={400} loading="eager" sizes="(min-width: 768px) 78px, 45px" className="block h-16 w-auto md:h-[112px]" />
          </a>
          <div className="ml-auto hidden items-center gap-6 text-[15px] font-semibold lg:flex">
            {links.map((l) => (
              <a key={l.label} href={l.href} className="text-[#4a5d6b] transition-colors hover:text-[#0b2030]">
                {l.label}
              </a>
            ))}
          </div>
          <a
            href={`${home}#contact`}
            className="ml-auto inline-flex min-h-12 items-center whitespace-nowrap rounded-full bg-[#0B7C86] px-5 font-bold text-white transition-colors hover:bg-[#086570] lg:ml-0"
          >
            Book a pad walk
          </a>
          <button
            className="flex flex-col gap-1.5 p-2 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <span className="block h-0.5 w-6 bg-[#0b2030]" />
            <span className="block h-0.5 w-6 bg-[#0b2030]" />
            <span className="block h-0.5 w-6 bg-[#0b2030]" />
          </button>
        </div>
        {open && (
          <div className="flex flex-col gap-4 border-t border-[#dfe7ec] px-[max(5vw,16px)] pb-5 pt-4 lg:hidden">
            {links.map((l) => (
              <a key={l.label} href={l.href} className="font-semibold text-[#0b2030]" onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
          </div>
        )}
      </nav>
    </>
  );
}
