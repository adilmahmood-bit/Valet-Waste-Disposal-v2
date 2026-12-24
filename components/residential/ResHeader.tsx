import Image from "next/image";
import Link from "next/link";
import { IconPhone } from "@tabler/icons-react";
import { residential } from "@/config/residential";
import { VALET } from "@/lib/sites";
import MobileMenu from "./MobileMenu";
import HeaderMenu from "./HeaderMenu";
import { cityPages } from "./cities";

// Shown first in the header bar on desktop. (The logo is the homes page.)
const mainLinks = [
  { label: "Short-Term Rentals", href: "/hosts" },
  { label: "Pricing", href: "/residential/pricing" },
];
const homesLink = { label: "Homes", href: "/" };
// Our apartment site, after Resources (Adil, 2026-12-24).
const apartmentsLink = { label: "For Apartments", href: VALET };
const aboutLink = { label: "About Us", href: "/about" };
// The "Service Area" dropdown: the ZIP check page, then every city page.
const checkZip = { label: "Check your ZIP code", href: "/residential/service-area" };
const areaLinks = cityPages.map((c) => ({ label: c.name, href: `/residential/${c.slug}` }));
// Tucked under the "Resources" dropdown on desktop.
const resourceLinks = [
  { label: "FAQ", href: "/residential/faq" },
  { label: "Trash Day SD Guide", href: "/residential/trash-day" },
  { label: "For seniors", href: "/residential/seniors" },
  { label: "Property managers & HOAs", href: "/residential/partners" },
  { label: "Blog", href: "/blog" },
  { label: "Contact us", href: "/contact" },
];

export default function ResHeader() {
  return (
    // Same blue as the main site's nav bar.
    <header className="relative bg-[#1B4F72] text-white">
      <div className="max-w-6xl mx-auto px-4 h-[72px] md:h-20 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 md:gap-3 min-w-0">
          {/* Through the image optimizer, so phones get a small copy. */}
          <Image src="/logo/vwd-icon-white.png" alt="Doorstep Disposal logo" aria-hidden="true" width={162} height={256} sizes="32px" loading="eager" className="h-10 md:h-12 w-auto shrink-0" />
          <span className="leading-tight min-w-0">
            <span className="block font-bold text-lg md:text-2xl lg:text-xl xl:text-2xl tracking-tight whitespace-nowrap">Doorstep Disposal</span>
            <span className="block text-[11px] md:text-xs font-medium uppercase tracking-[0.18em] text-res-teal">For Homes</span>
          </span>
        </Link>
        {/* Full link bar from laptop width; below that the ☰ menu (MobileMenu) has every link. */}
        <nav className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-sm font-medium whitespace-nowrap">
          {mainLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-res-teal transition-colors">
              {l.label}
            </Link>
          ))}
          <HeaderMenu label="Service Area" id="res-area-menu" lead={checkZip} links={areaLinks} wide />
          <HeaderMenu label="Resources" id="res-resources-menu" links={resourceLinks} />
          <Link href={apartmentsLink.href} className="hover:text-res-teal transition-colors">{apartmentsLink.label}</Link>
          <Link href={aboutLink.href} className="hover:text-res-teal transition-colors">{aboutLink.label}</Link>
        </nav>
        <div className="flex items-center gap-1.5 shrink-0">
        <a
          href={`tel:${residential.contact.phoneHref}`}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-res-teal-dark hover:bg-res-teal px-4 py-2 text-sm font-semibold transition-colors"
        >
          <IconPhone size={16} stroke={2} aria-hidden="true" />
          <span className="hidden sm:inline lg:hidden xl:inline">{residential.contact.phone}</span>
          <span className="sm:hidden lg:inline xl:hidden">Call</span>
        </a>
        <MobileMenu links={[homesLink, ...mainLinks]} areas={[checkZip, ...areaLinks]} moreLinks={[...resourceLinks, apartmentsLink, aboutLink]} />
        </div>
      </div>
    </header>
  );
}
