import Image from "next/image";
import Link from "next/link";
import { VALET } from "@/lib/sites";
import MobileMenu from "./MobileMenu";
import HeaderMenu from "./HeaderMenu";
import CartLink from "./CartLink";
import { cityPages } from "./cities";

// Order set by Adnan, 2026-12-24: Home and About Us first, Contact Us last.
const mainLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Short-Term Rentals", href: "/hosts" },
  { label: "Pricing", href: "/residential/pricing" },
];
// Our apartment site, after Resources (Adil, 2026-12-24).
const apartmentsLink = { label: "For Apartments", href: VALET };
const contactLink = { label: "Contact Us", href: "/contact" };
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
];

export default function ResHeader() {
  return (
    // Same blue as the main site's nav bar.
    <header className="relative bg-[#1B4F72] text-white">
      <div className="max-w-6xl nav:max-w-none mx-auto px-4 nav:px-6 min-[85rem]:px-8 h-[72px] md:h-20 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 md:gap-3 min-w-0">
          {/* Through the image optimizer, so phones get a small copy. */}
          <Image src="/logo/vwd-icon-white.png" alt="Doorstep Disposal logo" aria-hidden="true" width={162} height={256} sizes="32px" loading="eager" className="h-10 md:h-12 w-auto shrink-0" />
          <span className="leading-tight min-w-0">
            {/* Two lines on phones, so it fits beside Free trial, the cart and the menu. */}
            <span className="block font-bold text-sm min-[22.5rem]:text-lg md:text-2xl nav:text-lg min-[85rem]:text-2xl tracking-tight whitespace-nowrap">Doorstep <br className="min-[27rem]:hidden" />Disposal</span>
            <span className="hidden min-[27rem]:block text-[11px] md:text-xs font-medium uppercase tracking-[0.18em] text-res-teal">For Homes</span>
          </span>
        </Link>
        {/* Full link bar from 1200px (the "nav" breakpoint in globals.css); below that the ☰ menu (MobileMenu) has every link. */}
        <nav className="hidden nav:flex items-center gap-3.5 min-[85rem]:gap-6 text-[13px] min-[85rem]:text-sm font-medium whitespace-nowrap">
          {mainLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-res-teal transition-colors">
              {l.label}
            </Link>
          ))}
          <HeaderMenu label="Service Area" id="res-area-menu" lead={checkZip} links={areaLinks} wide />
          <HeaderMenu label="Resources" id="res-resources-menu" links={resourceLinks} />
          <Link href={apartmentsLink.href} className="hover:text-res-teal transition-colors">{apartmentsLink.label}</Link>
          <Link href={contactLink.href} className="hover:text-res-teal transition-colors">{contactLink.label}</Link>
        </nav>
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <Link href="/residential/free-trial" className="shrink-0 whitespace-nowrap rounded-full bg-res-teal-dark hover:bg-res-teal px-3 sm:px-5 py-2 text-[13px] sm:text-sm font-semibold transition-colors">
            Free trial
          </Link>
          <CartLink />
          <MobileMenu links={mainLinks} areas={[checkZip, ...areaLinks]} moreLinks={[...resourceLinks, apartmentsLink, contactLink]} />
        </div>
      </div>
    </header>
  );
}
