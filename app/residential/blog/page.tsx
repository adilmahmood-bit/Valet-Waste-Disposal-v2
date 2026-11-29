import type { Metadata } from "next";
import Link from "next/link";
import { livePostsFor, formatPostDate as fmt } from "@/lib/blog";
import { VALET } from "@/lib/sites";

// The Doorstep Disposal blog: home and short-term rental posts. proxy.ts serves this page at
// yourdoorstepdisposal.com/blog; apartment posts are on valetwastedisposal.com/blog.

const description =
  "Trash tips for San Diego County homes and short-term rentals: trash day rules, Airbnb trash, mattress and bulky item pickup.";

export const metadata: Metadata = {
  title: { absolute: "San Diego Trash Tips for Homes & Rental Hosts | Doorstep Disposal" },
  description,
  alternates: { canonical: "/blog" },
  openGraph: { title: "Doorstep Disposal Blog", description, url: "/blog" },
};

export default function DoorstepBlogIndex() {
  const posts = livePostsFor("doorstep");
  return (
    <section className="px-4 py-12 md:py-16">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-bold">Trash tips for San Diego homes and rental hosts</h1>
        <p className="mt-4 text-lg text-res-navy/80">
          We roll trash cans to the curb and back for homes and short-term rentals across San Diego County. This is where
          we write down what we learn: each city&apos;s rules, Airbnb trash, and what haulers will and won&apos;t pick up.
        </p>
        <ul className="mt-10 space-y-6">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}`} className="group block rounded-3xl border border-res-navy/10 bg-white overflow-hidden hover:shadow-md transition-shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} className="w-full h-48 object-cover" />
                <div className="p-6">
                  <p className="text-sm text-res-navy/60">
                    Updated <time dateTime={p.updated}>{fmt(p.updated)}</time> · {p.readMinutes} min read
                  </p>
                  <h2 className="text-xl md:text-2xl font-bold mt-1 group-hover:text-res-teal-dark">{p.title}</h2>
                  <p className="mt-2 text-res-navy/80">{p.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-res-navy/80">
          Manage an apartment community?{" "}
          <a href={`${VALET}/blog`} className="font-semibold text-res-teal-dark hover:underline">
            Read our valet trash field notes
          </a>
          .
        </p>
      </div>
    </section>
  );
}
