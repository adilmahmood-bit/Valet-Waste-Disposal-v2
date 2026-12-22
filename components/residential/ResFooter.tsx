import Link from "next/link";
import { VALET } from "@/lib/sites";
import { residential } from "@/config/residential";
import { FACEBOOK_PAGE, GOOGLE_REVIEW, GOOGLE_SHARE, INSTAGRAM_PAGE, LINKEDIN_PAGE, NEXTDOOR_PAGE, TIKTOK_PAGE } from "./schema";

export default function ResFooter() {
  const { contact } = residential;
  return (
    <footer className="bg-res-navy text-white/80 text-sm pb-24 md:pb-0">
      <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="font-semibold text-white">Doorstep Disposal</p>
          <p className="mt-1">Trash-to-curb service by Valet Waste Disposal. Locally owned in San Diego.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Call or text us</p>
          <p className="mt-1">
            <a href={`tel:${contact.phoneHref}`} className="hover:text-white">{contact.phone}</a>
          </p>
          <p>
            <a href={`mailto:${contact.email}`} className="hover:text-white break-all">{contact.email}</a>
          </p>
          <p className="mt-3">
            <a href={GOOGLE_SHARE} target="_blank" rel="noopener noreferrer" className="hover:text-white">Google</a>
            {" · "}
            <a href={NEXTDOOR_PAGE} target="_blank" rel="noopener noreferrer" className="hover:text-white">Nextdoor</a>
            {" · "}
            <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer" className="hover:text-white">Facebook</a>
            {" · "}
            <a href={INSTAGRAM_PAGE} target="_blank" rel="noopener noreferrer" className="hover:text-white">Instagram</a>
            {" · "}
            <a href={TIKTOK_PAGE} target="_blank" rel="noopener noreferrer" className="hover:text-white">TikTok</a>
            {" · "}
            <a href={LINKEDIN_PAGE} target="_blank" rel="noopener noreferrer" className="hover:text-white">LinkedIn</a>
          </p>
          <p className="mt-3">
            <a href={GOOGLE_REVIEW} target="_blank" rel="noopener noreferrer" className="font-semibold text-white hover:text-res-teal">Review us on Google</a>
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <Link href="/account" className="font-semibold text-white hover:text-res-teal">Customer sign-in</Link>
          <Link href="/residential/pricing" className="hover:text-white">Pricing</Link>
          <Link href="/residential/service-area" className="hover:text-white">Service area</Link>
          <Link href="/residential/north-county" className="hover:text-white">North County</Link>
          <Link href="/residential/trash-day" className="hover:text-white">When is trash day?</Link>
          <Link href="/residential/seniors" className="hover:text-white">For seniors</Link>
          <Link href="/hosts" className="hover:text-white">Airbnb &amp; Vrbo hosts</Link>
          <Link href="/residential/partners" className="hover:text-white">Partners</Link>
          <Link href="/residential/faq" className="hover:text-white">FAQ</Link>
          <Link href="/about" className="hover:text-white">About us</Link>
          <Link href="/contact" className="hover:text-white">Contact us</Link>
          <Link href="/residential/terms" className="hover:text-white">Service terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy notice</Link>
          <Link href="/blog" className="hover:text-white">Blog</Link>
          <a href={VALET} className="hover:text-white">For apartments</a>
        </div>
      </div>
    </footer>
  );
}
