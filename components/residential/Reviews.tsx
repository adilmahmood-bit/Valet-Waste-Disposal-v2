import { IconQuoteFilled, IconStarFilled } from "@tabler/icons-react";
import JsonLd from "@/components/JsonLd";
import { BRAND, BUSINESS_ID } from "@/components/residential/schema";

// Real 5-star Google reviews from Doorstep Disposal clients, quoted as written. `date` is when
// each was posted on Google. They are also marked up as schema.org Reviews of the business.
const reviews = [
  {
    name: "Bailee",
    date: "2026-12-07",
    role: "STR manager",
    text: "Adil and his team are fantastic! Their trash service and communication platform make coordinating when our bins are taken out and brought back in incredibly seamless and easy. The entire process is efficient, reliable, and user-friendly. I would highly recommend their team to any short-term rental operators in the San Diego area. Thank you for providing such a great service!",
  },
  {
    name: "Nathaniel",
    date: "2026-12-04",
    role: "Property manager",
    text: "Door step disposal is the most professional trash valet I’ve worked with in along time, he’s always on time to taking out my bins and bringing them back. I would recommend him at any time!",
  },
  {
    name: "Justin",
    date: "2026-12-09",
    role: "STR manager",
    text: "Adil has been a pleasure to work with. Very responsive plus I have a photo dashboard for me to check in on all my properties. Would recommend if you're looking for somebody reliable.",
  },
];

const GOOGLE_REVIEWS = "https://www.google.com/maps/place/Doorstep+Disposal/@32.9173924,-117.1520575,10z/data=!4m6!3m5!1s0x605a70a891288f49:0x5578080583d52eca!8m2!3d32.9173924!4d-117.1520576!16s%2Fg%2F11zkyrvklp";

type Review = (typeof reviews)[number];

function Stars({ size }: { size: number }) {
  return (
    <div className="flex gap-0.5 text-amber-400" role="img" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <IconStarFilled key={i} size={size} aria-hidden="true" />
      ))}
    </div>
  );
}

function Byline({ r }: { r: Review }) {
  return (
    <figcaption className="mt-4">
      <span className="font-semibold text-res-navy">{r.name}</span>
      <span className="text-sm text-slate-500"> · {r.role}</span>
    </figcaption>
  );
}

// The first review is the featured one: large on the left, the others stacked beside it.
export default function Reviews({ className = "py-10 md:py-16" }: { className?: string }) {
  const [featured, ...rest] = reviews;
  return (
    <section className={className} aria-labelledby="reviews-heading">
      {/* Reviews attached to the business entity (same @id as the rest of the site's structured data).
          No aggregateRating: the full rating lives on the Google Business Profile. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          "@id": BUSINESS_ID,
          name: BRAND,
          review: reviews.map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            datePublished: r.date,
            reviewBody: r.text,
            reviewRating: { "@type": "Rating", ratingValue: 5, bestRating: 5, worstRating: 1 },
            publisher: { "@type": "Organization", name: "Google" },
          })),
        }}
      />
      <div className="max-w-6xl mx-auto px-4">
        <h2 id="reviews-heading" className="text-2xl md:text-3xl font-bold text-center">What our clients say</h2>
        <div className="mt-6 md:mt-10 grid gap-4 lg:grid-cols-5 lg:gap-6">
          <figure className="lg:col-span-3 flex flex-col justify-center rounded-3xl bg-res-mist p-6 md:p-10">
            <IconQuoteFilled className="size-12 md:size-16 text-res-teal" aria-hidden="true" />
            <div className="mt-3">
              <Stars size={20} />
            </div>
            <blockquote className="mt-4 text-xl md:text-[1.75rem] font-semibold leading-snug text-res-navy">“{featured.text}”</blockquote>
            <Byline r={featured} />
          </figure>
          <div className="lg:col-span-2 grid gap-4 lg:gap-6">
            {rest.map((r) => (
              <figure key={r.name} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 md:p-7">
                <Stars size={18} />
                <blockquote className="mt-3 text-slate-700 leading-relaxed">“{r.text}”</blockquote>
                <Byline r={r} />
              </figure>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center">
          <a href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer" className="font-semibold text-res-teal-dark underline underline-offset-4">
            Read all our 5-star reviews on Google ↗
          </a>
        </p>
      </div>
    </section>
  );
}
