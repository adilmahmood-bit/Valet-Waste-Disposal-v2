import { IconStarFilled } from "@tabler/icons-react";

// Real 5-star Google reviews from Doorstep Disposal clients. Quote them as written; trim only at a sentence end.
const reviews = [
  {
    name: "Bailee",
    role: "STR manager",
    text: "Adil and his team are fantastic! Their trash service and communication platform make coordinating when our bins are taken out and brought back in incredibly seamless and easy. The entire process is efficient, reliable, and user-friendly. I would highly recommend their team to any short-term rental operators in the San Diego area. Thank you for providing such a great service!",
  },
  {
    name: "Nathaniel",
    role: "Property manager",
    text: "Door step disposal is the most professional trash valet I’ve worked with in along time, he’s always on time to taking out my bins and bringing them back. I would recommend him at any time!",
  },
  {
    name: "Justin",
    role: "STR manager",
    text: "Adil has been a pleasure to work with. Very responsive plus I have a photo dashboard for me to check in on all my properties. Would recommend if you're looking for somebody reliable.",
  },
];

const GOOGLE_REVIEWS = "https://www.google.com/maps/place/Doorstep+Disposal/@32.9173924,-117.1520575,10z/data=!4m6!3m5!1s0x605a70a891288f49:0x5578080583d52eca!8m2!3d32.9173924!4d-117.1520576!16s%2Fg%2F11zkyrvklp";

export default function Reviews({ className = "py-10 md:py-16" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="reviews-heading">
      <div className="max-w-6xl mx-auto px-4">
        <h2 id="reviews-heading" className="text-2xl md:text-3xl font-bold text-center">What our clients say</h2>
        <div className="mt-6 md:mt-10 grid gap-4 md:grid-cols-3 md:gap-6">
          {reviews.map((r) => (
            <figure key={r.name} className="flex flex-col rounded-2xl bg-res-mist p-5 md:p-7">
              <div className="flex gap-0.5 text-amber-400" role="img" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <IconStarFilled key={i} size={18} aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-3 flex-1 text-slate-700 leading-relaxed">“{r.text}”</blockquote>
              <figcaption className="mt-4">
                <span className="font-semibold text-res-navy">{r.name}</span>
                <span className="text-sm text-slate-500"> · {r.role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-5 text-center text-sm">
          <a href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer" className="font-semibold text-res-teal-dark underline underline-offset-4">
            Read all our 5-star reviews on Google
          </a>
        </p>
      </div>
    </section>
  );
}
