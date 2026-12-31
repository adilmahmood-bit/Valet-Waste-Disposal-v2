import Image from "next/image";
import { IconCamera } from "@tabler/icons-react";

// Cans out / cans back strip near the top of the homes and hosts pages. Photos from
// our San Diego route, picked by Adil 2026-12-31. In the "back" photo AI moved the blue can to sit centered,
// so the section doesn't call them "real photos". The stamp on each shows what customers see in their
// account; its address and times are an example set by Adil, and the section says so.
const EXAMPLE_ADDRESS = ["250 N Pacific St", "San Diego, CA 92109"];
const shots = [
  {
    src: "/our-work/trash-can-valet-north-park.jpg",
    label: "Cans out",
    when: "The evening before pickup",
    stamp: "Wed 5:03 PM",
    alt: "Green, blue and gray City of San Diego cans lined up at the curb in front of a home",
    w: 720,
    h: 1280,
    position: "50% 32%",
  },
  {
    src: "/our-work/trash-can-valet-san-diego-back.jpg",
    label: "Cans back",
    when: "After the truck comes",
    stamp: "Thu 1:53 PM",
    alt: "Green, blue and gray cans lined up back in their spot against a wood fence after pickup",
    w: 1125,
    h: 2000,
    position: "50% 46%",
  },
];

// The photos are cropped to a square, so a wide one is drawn wider than its box; its `sizes` says so,
// or the browser picks a copy that is too small and it looks blurry.
export default function PhotoProof() {
  return (
    <section className="bg-[#A7E1E8] py-8 md:py-12" aria-labelledby="photo-proof-heading">
      <div className="max-w-6xl mx-auto px-4 grid gap-5 md:grid-cols-[1fr_1.7fr] md:items-center md:gap-10 text-res-navy">
        <div>
          <IconCamera size={32} className="text-res-teal-dark" aria-hidden="true" />
          <h2 id="photo-proof-heading" className="mt-2 text-2xl md:text-3xl font-bold">Photo proof on every visit</h2>
          <p className="mt-2 md:text-lg">
            We take a photo when your cans go out and another when they&apos;re back. See them anytime in your online account.
          </p>
          <p className="mt-2 text-sm text-res-navy/75">Photos from our San Diego route. The address and times on them are an example.</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 md:gap-5">
          {shots.map((s) => (
            <li key={s.src}>
              <figure className="lift relative overflow-hidden rounded-2xl bg-white shadow-sm">
                <Image src={s.src} alt={s.alt} width={s.w} height={s.h} sizes={s.w > s.h ? "(min-width: 768px) 640px, 90vw" : "(min-width: 768px) 350px, 50vw"} className="aspect-square w-full object-cover" style={{ objectPosition: s.position }} />
                <p className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 via-black/45 to-transparent px-2.5 pt-2 pb-6 md:px-3 md:pt-3 font-mono text-[10px] leading-snug sm:text-xs md:text-sm md:leading-snug font-bold text-white [text-shadow:0_1px_2px_#000]">
                  <span className="block uppercase">
                    <span className="block sm:inline">{s.label}</span>
                    <span className="hidden sm:inline"> · </span>
                    {EXAMPLE_ADDRESS[0]}
                  </span>
                  <span className="block uppercase">{EXAMPLE_ADDRESS[1]}</span>
                  <span className="block">{s.stamp}</span>
                </p>
                <figcaption className="p-3 md:p-4">
                  <span className="block font-bold">{s.label}</span>
                  <span className="block text-sm text-slate-600">{s.when}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
