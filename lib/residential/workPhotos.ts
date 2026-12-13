// Service photos shown in the "Our work" gallery on the homes page. Each entry is a res_visits
// id whose photo lives in the private visit-photos bucket; /api/work-photos/<id> serves only
// the ids listed here, so no other visit photo can be fetched publicly. Pick new ones from
// the ops portal's Photos tab (/admin/residential/photos). Captions name the city only, never the street.
export const workPhotos: { visitId: string; caption: string }[] = [
  { visitId: "c0a56ec8-86b3-4c9e-b9cc-79601676c744", caption: "Cans out the evening before trash day in San Diego, lined up at the curb and ready for the truck." },
  { visitId: "9093980d-bb8b-4274-8189-750a6f281c06", caption: "Trash and recycling rolled from the side yard to the curb in Escondido." },
  { visitId: "4b053456-04f1-4c5d-b2a4-542d5e4548cf", caption: "Weekly trash, recycling and green waste can service in San Diego, with a photo at every stop." },
  { visitId: "ba9cb3ee-6a86-4b6a-902d-aaf038e6049f", caption: "Every can out on time in Lemon Grove, then back to its spot after pickup." },
  { visitId: "4acbc5a3-3005-49e4-80b4-0bc6c109e937", caption: "Trash can valet in Imperial Beach: cans out from the garage the night before collection." },
  { visitId: "995ec14a-b57a-4b75-8573-77fbd603714c", caption: "Rain or shine, day or night: recycling out at the curb in Carlsbad." },
  { visitId: "025f5268-146e-45ec-8a89-4f8f52f03f68", caption: "Curbside can service in San Diego. No hauling heavy cans down the driveway." },
  { visitId: "4012e37a-85e5-4623-93e0-20fc43712fd9", caption: "Trash day handled in Escondido, so the owner doesn't have to think about it." },
];

export const workPhotoIds = new Set(workPhotos.map((p) => p.visitId));
