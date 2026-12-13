// Service photos shown in the "Our work" gallery on the homes page. Each entry is a res_visits
// id whose photo lives in the private visit-photos bucket; /api/work-photos/<id> serves only
// the ids listed here, so no other visit photo can be fetched publicly. Pick new ones from
// the ops portal's Photos tab (/admin/residential/photos). Captions name the city only, never the street.
export const workPhotos: { visitId: string; caption: string }[] = [];

export const workPhotoIds = new Set(workPhotos.map((p) => p.visitId));
