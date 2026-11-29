import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { DOORSTEP } from "@/lib/sites";
import { livePostsFor, formatPostDate as fmt, type Post } from "@/lib/blog";

// Apartment posts only. Home and short-term rental posts are on yourdoorstepdisposal.com/blog.
const description =
  "Field notes for San Diego County apartment managers: valet trash costs, porter time, dumpster pads and contamination fines.";

export const metadata: Metadata = {
  title: { absolute: "Valet Trash Blog for San Diego Apartment Managers" },
  description,
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Valet Trash Blog for San Diego Apartment Managers",
    description,
    url: "/blog",
    siteName: "Valet Waste Disposal",
    locale: "en_US",
    type: "website",
    images: [{ url: "/hero-building.jpg", width: 1728, height: 972, alt: "Mid-rise apartment building in downtown San Diego" }],
  },
  twitter: { card: "summary_large_image" },
};


function PostCard({ p }: { p: Post }) {
  return (
    <li>
      <Link href={`/blog/${p.slug}`} className="group block rounded-3xl border border-border bg-white overflow-hidden hover:shadow-md transition-shadow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} className="w-full h-48 object-cover" />
        <div className="p-6">
          <p className="text-sm text-muted">
            Updated <time dateTime={p.updated}>{fmt(p.updated)}</time> · {p.readMinutes} min read
          </p>
          <h3 className="font-heading text-2xl text-ink mt-1 group-hover:text-teal">{p.title}</h3>
          <p className="mt-2 text-ink-mid">{p.description}</p>
        </div>
      </Link>
    </li>
  );
}

export default function BlogIndex() {
  return (
    <>
      <section className="px-4 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-heading text-4xl sm:text-5xl text-ink">Field notes for San Diego apartment managers</h1>
          <p className="mt-4 text-lg text-ink-mid">
            We&apos;re a local, owner-operated valet trash service. We collect trash at apartment doors five nights a week,
            and this is where we write down what we learn walking apartment communities: dumpster pads, porter time and
            contamination fines.
          </p>
          <ul className="mt-12 space-y-6">
            {livePostsFor("valet").map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </ul>
          <p className="mt-12 text-ink-mid">
            Looking for trash tips for a house or short-term rental?{" "}
            <a href={`${DOORSTEP}/blog`} className="font-semibold text-teal hover:underline">Read the Doorstep Disposal blog</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
