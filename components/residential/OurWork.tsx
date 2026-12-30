import Image from "next/image";
import JsonLd from "@/components/JsonLd";
import { BRAND, SITE, businessRef } from "@/components/residential/schema";
import PhotoLoop from "@/components/residential/PhotoLoop";
import { workPhotos } from "@/components/residential/ourWorkPhotos";

// "Our work" strip on the homes page: real service photos drifting sideways in a loop, plus an
// ImageGallery of ImageObjects (what each photo shows and where) for search engines and AI tools.
export default function OurWork({ className = "pb-10 md:pb-20" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="our-work-heading">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          name: "Doorstep Disposal trash can valet photos around San Diego",
          description: "Real service photos of trash, recycling and green waste cans set at the curb by Doorstep Disposal in San Diego and North County.",
          about: businessRef(),
          image: workPhotos.map((p) => ({
            "@type": "ImageObject",
            contentUrl: `${SITE}${p.src}`,
            url: `${SITE}${p.src}`,
            width: p.w,
            height: p.h,
            name: `Trash can valet in ${p.area}`,
            caption: p.caption,
            description: p.alt,
            contentLocation: { "@type": "Place", name: p.area, address: { "@type": "PostalAddress", addressLocality: p.area.split(", ").pop(), addressRegion: "CA", addressCountry: "US" } },
            // Spelled out rather than businessRef(): Google needs the type here (Organization or Person).
            creator: { "@type": "Organization", name: BRAND, url: SITE },
            copyrightHolder: { "@type": "Organization", name: BRAND, url: SITE },
            copyrightNotice: `© ${BRAND}`,
            creditText: BRAND,
            license: `${SITE}/residential/photo-use`,
            acquireLicensePage: `${SITE}/residential/photo-use`,
          })),
        }}
      />
      <div className="max-w-6xl mx-auto px-4">
        <PhotoLoop
          label="Photos of our work"
          header={
            <>
              <h2 id="our-work-heading" className="text-2xl md:text-3xl font-bold">Our work around San Diego</h2>
              <p className="mt-2 text-slate-600">Real photos from our routes.</p>
            </>
          }
          copy={cards(true)}
        >
          {cards(false)}
        </PhotoLoop>
      </div>
    </section>
  );
}

// The strip shows the cards twice so it can loop. The second set is hidden from screen readers and has no alt text.
const cards = (copy: boolean) =>
  workPhotos.map((p) => (
    <li key={copy ? `copy-${p.src}` : p.src} aria-hidden={copy || undefined} className="shrink-0 w-[78%] sm:w-[45%] lg:w-[31%]">
      <figure className="lift h-full rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <Image src={p.src} alt={copy ? "" : p.alt} title={copy ? undefined : `Trash can valet in ${p.area}`} width={p.w} height={p.h} sizes={p.w / p.h > 4 / 3 ? "(min-width: 1024px) 480px, (min-width: 640px) 60vw, 104vw" : "(min-width: 1024px) 360px, (min-width: 640px) 45vw, 78vw"} className="w-full aspect-[4/3] object-cover" />
        <figcaption className="p-4 md:p-5 text-slate-700 leading-relaxed">{p.caption}</figcaption>
      </figure>
    </li>
  ));
