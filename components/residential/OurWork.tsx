import { workPhotos } from "@/lib/residential/workPhotos";

// "Our work" strip on the homes page: real service photos from the ops portal, scrolled sideways.
// Photos come from /api/work-photos/<visit id>, which only serves the ids in workPhotos.
export default function OurWork({ className = "pb-10 md:pb-20" }: { className?: string }) {
  if (!workPhotos.length) return null;
  return (
    <section className={className} aria-labelledby="our-work-heading">
      <div className="max-w-6xl mx-auto px-4">
        <h2 id="our-work-heading" className="text-2xl md:text-3xl font-bold">Our work around San Diego</h2>
        <p className="mt-2 text-slate-600">Real photos from our routes. Scroll to see more.</p>
        <ul className="mt-6 -mx-4 px-4 flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory pb-4 [scrollbar-color:theme(colors.slate.300)_transparent]">
          {workPhotos.map((p) => (
            <li key={p.visitId} className="snap-start shrink-0 w-[78%] sm:w-[45%] lg:w-[31%] rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/work-photos/${p.visitId}`} alt={p.caption} loading="lazy" className="w-full aspect-[4/3] object-cover" />
              <p className="p-4 md:p-5 text-slate-700 leading-relaxed">{p.caption}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
