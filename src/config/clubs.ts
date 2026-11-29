/**
 * Hand-maintained club table: display names and cross-source ids.
 * Club names are plain text only (no crests). Add `apiFootballName` when the
 * API-Football name does not normalise to the same string as `shortName`.
 */
export interface ClubConfig {
  slug: string;
  shortName: string;
  transfermarktId?: string;
  apiFootballName?: string;
}

export const CLUBS: ClubConfig[] = [
  { slug: "argentinos-juniors", shortName: "Argentinos Juniors", transfermarktId: "1030" },
  { slug: "aldosivi", shortName: "Aldosivi", transfermarktId: "12301" },
  { slug: "atletico-tucuman", shortName: "Atlético Tucumán", transfermarktId: "14554" },
  { slug: "banfield", shortName: "Banfield", transfermarktId: "830" },
  { slug: "barracas-central", shortName: "Barracas Central", transfermarktId: "25184" },
  { slug: "belgrano", shortName: "Belgrano", transfermarktId: "2417" },
  { slug: "boca-juniors", shortName: "Boca Juniors", transfermarktId: "189" },
  { slug: "central-cordoba", shortName: "Central Córdoba (SdE)", transfermarktId: "31284", apiFootballName: "Central Cordoba de Santiago" },
  { slug: "defensa-y-justicia", shortName: "Defensa y Justicia", transfermarktId: "2402" },
  { slug: "estudiantes", shortName: "Estudiantes (LP)", transfermarktId: "288", apiFootballName: "Estudiantes L.P." },
  { slug: "estudiantes-rio-cuarto", shortName: "Estudiantes (RC)", transfermarktId: "14602" },
  { slug: "gimnasia", shortName: "Gimnasia (LP)", transfermarktId: "1106", apiFootballName: "Gimnasia L.P." },
  { slug: "gimnasia-mendoza", shortName: "Gimnasia (Mza)", transfermarktId: "14687" },
  { slug: "godoy-cruz", shortName: "Godoy Cruz", transfermarktId: "12574" },
  { slug: "huracan", shortName: "Huracán", transfermarktId: "2063" },
  { slug: "independiente", shortName: "Independiente", transfermarktId: "1234" },
  { slug: "independiente-rivadavia", shortName: "Independiente Rivadavia", transfermarktId: "12179" },
  { slug: "instituto", shortName: "Instituto", transfermarktId: "1829" },
  { slug: "lanus", shortName: "Lanús", transfermarktId: "333" },
  { slug: "newells-old-boys", shortName: "Newell's Old Boys", transfermarktId: "1286" },
  { slug: "platense", shortName: "Platense", transfermarktId: "928" },
  { slug: "racing-club", shortName: "Racing Club", transfermarktId: "1444" },
  { slug: "riestra", shortName: "Deportivo Riestra", transfermarktId: "19775" },
  { slug: "river-plate", shortName: "River Plate", transfermarktId: "209" },
  { slug: "rosario-central", shortName: "Rosario Central", transfermarktId: "1418" },
  { slug: "san-lorenzo", shortName: "San Lorenzo", transfermarktId: "1775" },
  { slug: "san-martin-san-juan", shortName: "San Martín (SJ)", transfermarktId: "10511" },
  { slug: "sarmiento", shortName: "Sarmiento", transfermarktId: "12454" },
  { slug: "talleres", shortName: "Talleres", transfermarktId: "3938" },
  { slug: "tigre", shortName: "Tigre", transfermarktId: "11831" },
  { slug: "union", shortName: "Unión", transfermarktId: "7097" },
  { slug: "velez-sarsfield", shortName: "Vélez Sarsfield", transfermarktId: "1029" },
];

/** Normalised name for loose matching across sources. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(club|atletico|ca|cd|asociacion|deportivo|de|la|el|ac)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(name: string): string {
  return normalizeName(name).replace(/ /g, "-");
}
