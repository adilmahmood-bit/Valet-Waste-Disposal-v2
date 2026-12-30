// Real service photos for the homes page "Our work" strip, also listed in the image sitemap and
// in ImageObject structured data so search engines and AI tools can read what and where each is.
// House numbers, plates and signs are blurred in the files; text names the area, never the street.
export type WorkPhoto = { src: string; w: number; h: number; area: string; caption: string; alt: string };

export const workPhotos: WorkPhoto[] = [
  {
    src: "/our-work/trash-can-valet-college-area.jpg", w: 1280, h: 960, area: "College Area, San Diego",
    caption: "College Area, San Diego: recycling and trash at the curb and ready for pickup.",
    alt: "Light blue recycling can and gray trash can at the curb in front of a blue single-story home in the College Area, San Diego",
  },
  {
    src: "/our-work/trash-can-valet-old-town-hillside.jpg", w: 1280, h: 960, area: "Old Town, San Diego",
    caption: "The hillside of Old Town, San Diego: the steps here made trash day hard for our senior customer. Now we take care of it every week.",
    alt: "Green waste, recycling and trash cans lined up at the curb in front of hillside homes with brick steps in Old Town, San Diego",
  },
  {
    src: "/our-work/trash-can-valet-mission-hills-san-diego.jpg", w: 1280, h: 960, area: "Mission Hills, San Diego",
    caption: "Mission Hills, San Diego: trash, green waste and recycling at the curb the evening before pickup.",
    alt: "Gray trash can, green waste can and blue recycling can at the curb in front of a white Spanish-style home in Mission Hills, San Diego",
  },
  {
    src: "/our-work/trash-can-valet-middletown-san-diego.jpg", w: 1280, h: 960, area: "Middletown, San Diego",
    caption: "Middletown, San Diego: all three cans lined up and ready for the morning truck.",
    alt: "Green waste, recycling and trash cans at the curb in front of a gray home with a white picket fence in Middletown, San Diego",
  },
  {
    src: "/our-work/trash-can-valet-solana-beach.jpg", w: 1280, h: 960, area: "Solana Beach",
    caption: "Solana Beach: heavy bins taken to the curb and back every week, so our customer never has to wrestle with them.",
    alt: "Two green waste cans, a blue recycling can and a black EDCO trash can lined up at the curb in front of a home in Solana Beach, CA",
  },
  {
    src: "/our-work/trash-can-valet-carlsbad-hillside.jpg", w: 1280, h: 960, area: "Carlsbad",
    caption: "Bins on a steep curb in Carlsbad. Trash day is now a thing of the past.",
    alt: "City of Carlsbad green waste can and gray trash can at a sloped curb in front of a two-story home in Carlsbad, CA",
  },
  {
    src: "/our-work/trash-can-valet-imperial-beach.jpg", w: 720, h: 1280, area: "Imperial Beach",
    caption: "Imperial Beach: cans rolled out from the garage and set at the curb, then put back after the truck comes.",
    alt: "Blue EDCO recycling can and black trash can rolled out in front of a garage in Imperial Beach, CA by Doorstep Disposal's trash can valet",
  },
  {
    src: "/our-work/trash-can-valet-north-park.jpg", w: 720, h: 1280, area: "North Park, San Diego",
    caption: "North Park, San Diego: all three City of San Diego cans out and ready for collection day.",
    alt: "City of San Diego green waste, recycling and trash cans lined up at the curb in North Park, San Diego for trash day",
  },
  {
    src: "/our-work/trash-can-valet-san-carlos.jpg", w: 640, h: 480, area: "San Carlos, San Diego",
    caption: "San Carlos, San Diego: recycling, trash and green waste lined up neatly at the curb.",
    alt: "Recycling, trash and green waste cans set out at the curb in front of a ranch house in San Carlos, San Diego",
  },
  {
    src: "/our-work/trash-can-valet-carlsbad-village.jpg", w: 1280, h: 720, area: "Carlsbad Village, Carlsbad",
    caption: "Carlsbad Village area: trash and recycling out at dusk the night before trash day.",
    alt: "City of Carlsbad trash and recycling cans at the curb at dusk the evening before pickup, Carlsbad Village area",
  },
  {
    src: "/our-work/trash-can-valet-golden-hill-san-diego.jpg", w: 720, h: 1280, area: "Golden Hill, San Diego",
    caption: "Golden Hill, San Diego: recycling out for a hillside townhome, with a photo at every stop.",
    alt: "Recycling can set at the curb on a hillside townhome street in Golden Hill, San Diego, with a view toward the mountains",
  },
  {
    src: "/our-work/trash-can-valet-carlsbad.jpg", w: 1280, h: 720, area: "Carlsbad",
    caption: "Carlsbad: recycling and trash at the curb, so the owner never has to think about trash day.",
    alt: "City of Carlsbad blue recycling can and gray trash can at the curb in front of a single-family home in Carlsbad, CA",
  },
];
