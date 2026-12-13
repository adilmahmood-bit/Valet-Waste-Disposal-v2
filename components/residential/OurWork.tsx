import Image from "next/image";

// "Our work" strip on the homes page: real service photos, scrolled sideways. Files live in
// public/our-work. House numbers, plates and signs are blurred; captions name the area, never the street.
const photos = [
  { src: "/our-work/escondido.jpg", w: 720, h: 1280, caption: "Escondido: trash, recycling and green waste lined up at the curb at sunset, the evening before pickup." },
  { src: "/our-work/imperial-beach.jpg", w: 720, h: 1280, caption: "Imperial Beach: cans rolled out from the garage and set at the curb, then put back after the truck comes." },
  { src: "/our-work/north-park.jpg", w: 720, h: 1280, caption: "North Park, San Diego: all three City of San Diego cans out and ready for collection day." },
  { src: "/our-work/san-carlos.jpg", w: 640, h: 480, caption: "San Carlos, San Diego: recycling, trash and green waste lined up neatly at the curb." },
  { src: "/our-work/carlsbad-village.jpg", w: 1280, h: 720, caption: "Carlsbad Village area: trash and recycling out at dusk the night before trash day." },
  { src: "/our-work/golden-hill.jpg", w: 720, h: 1280, caption: "Golden Hill, San Diego: recycling out for a hillside townhome, with a photo at every stop." },
  { src: "/our-work/carlsbad-lawn.jpg", w: 1280, h: 720, caption: "Carlsbad: recycling and trash at the curb, so the owner never has to think about trash day." },
];

export default function OurWork({ className = "pb-10 md:pb-20" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="our-work-heading">
      <div className="max-w-6xl mx-auto px-4">
        <h2 id="our-work-heading" className="text-2xl md:text-3xl font-bold">Our work around San Diego</h2>
        <p className="mt-2 text-slate-600">Real photos from our routes. Scroll to see more.</p>
        <ul className="mt-6 -mx-4 px-4 flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory pb-4">
          {photos.map((p) => (
            <li key={p.src} className="snap-start shrink-0 w-[78%] sm:w-[45%] lg:w-[31%] rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <Image src={p.src} alt={p.caption} width={p.w} height={p.h} sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 78vw" className="w-full aspect-[4/3] object-cover" />
              <p className="p-4 md:p-5 text-slate-700 leading-relaxed">{p.caption}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
