import Image from "next/image";
import { DOORSTEP } from "@/lib/sites";

// Valet Waste Disposal footer (homepage, blog and privacy notice). From the December 2026 redesign.
const GOOGLE_PROFILE = "https://share.google/65kLqEDc9SqsZ2sBX"; // "Valet Waste Disposal - San Diego"

export default function Footer() {
  const links = [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Blog", href: "/blog" },
    { label: "Privacy", href: "/privacy" },
    { label: "Homes and rentals", href: DOORSTEP },
    { label: "Find us on Google", href: GOOGLE_PROFILE, external: true },
  ];
  return (
    <footer className="bg-[#1B4F72] px-[max(5vw,16px)] py-8 text-sm text-white/80">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <Image src="/logo/vwd-logo-white.png" alt="Valet Waste Disposal" width={278} height={400} sizes="48px" className="h-[68px] w-auto" />
        <span>Valet trash for apartment communities in San Diego County</span>
        <span className="flex flex-wrap gap-x-2">
          {links.map((l, i) => (
            <span key={l.label}>
              {i > 0 && <span aria-hidden="true">· </span>}
              <a
                href={l.href}
                className="inline-block py-2 text-white hover:text-[#7FDDE6]"
                {...(l.external ? { target: "_blank", rel: "noopener" } : {})}
              >
                {l.label}
              </a>
            </span>
          ))}
        </span>
      </div>
      <p className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-white/70">
        <span>
          <a href="tel:+16193248875" className="inline-block py-2 text-white hover:text-[#7FDDE6]">619-324-8875</a> ·{" "}
          <a href="mailto:contact@valetwastedisposal.com" className="inline-block py-2 text-white hover:text-[#7FDDE6]">contact@valetwastedisposal.com</a>
        </span>
        <span>© {new Date().getFullYear()} Valet Waste Disposal, San Diego, California. All rights reserved.</span>
      </p>
    </footer>
  );
}
