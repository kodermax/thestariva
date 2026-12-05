import type { Locale } from "~/i18n/routing";

export const tutorialCatalog = [
  {
    slug: "botanical-wall-hanging",
    difficulty: "beginner",
    duration: "1h 45m",
    lessons: 8,
    price: 19,
  },
  {
    slug: "woven-lantern-cover",
    difficulty: "intermediate",
    duration: "2h 10m",
    lessons: 10,
    price: 24,
  },
  {
    slug: "sculptural-leaf-tapestry",
    difficulty: "advanced",
    duration: "3h 20m",
    lessons: 12,
    price: 32,
  },
] as const;

export type TutorialSlug = (typeof tutorialCatalog)[number]["slug"];

type TutorialCopy = {
  title: string;
  level: string;
  description: string;
  material: string;
  alt: string;
};

const tutorialCopy: Record<Locale, Record<TutorialSlug, TutorialCopy>> = {
  en: {
    "botanical-wall-hanging": {
      title: "Boho Botanical Wall Hanging",
      level: "Beginner",
      description:
        "Knot a row of soft cotton leaves and arrange them on a natural wooden dowel.",
      material: "3mm Single Twist Cotton Cord",
      alt: "Ivory macramé leaves suspended from a wooden dowel",
    },
    "woven-lantern-cover": {
      title: "Woven Macramé Lantern Cover",
      level: "Intermediate",
      description:
        "Wrap a glass lantern in an openwork pattern for a soft, warm glow.",
      material: "3mm Braided Cotton Cord",
      alt: "Glowing glass lantern wrapped in ivory macramé",
    },
    "sculptural-leaf-tapestry": {
      title: "Sculptural Leaf Tapestry",
      level: "Advanced",
      description:
        "Build depth and movement with layered leaves in olive, sand, and ivory.",
      material: "4mm Single Twist Cotton Cord",
      alt: "Layered olive and ivory macramé leaf tapestry",
    },
  },
  fr: {
    "botanical-wall-hanging": {
      title: "Suspension murale botanique bohème",
      level: "Débutant",
      description:
        "Nouez une rangée de feuilles en coton doux et disposez-les sur une tringle en bois naturel.",
      material: "Cordon de coton simple torsion 3 mm",
      alt: "Feuilles de macramé ivoire suspendues à une tringle en bois",
    },
    "woven-lantern-cover": {
      title: "Couvre-lanterne tissé en macramé",
      level: "Intermédiaire",
      description:
        "Habillez une lanterne en verre d’un motif ajouré pour une lumière douce et chaleureuse.",
      material: "Cordon de coton tressé 3 mm",
      alt: "Lanterne en verre lumineuse habillée de macramé ivoire",
    },
    "sculptural-leaf-tapestry": {
      title: "Tapisserie sculpturale de feuilles",
      level: "Avancé",
      description:
        "Créez profondeur et mouvement avec des feuilles superposées en olive, sable et ivoire.",
      material: "Cordon de coton simple torsion 4 mm",
      alt: "Tapisserie de feuilles de macramé superposées olive et ivoire",
    },
  },
  es: {
    "botanical-wall-hanging": {
      title: "Colgante botánico bohemio",
      level: "Principiante",
      description:
        "Anuda una fila de suaves hojas de algodón y colócalas en una barra de madera natural.",
      material: "Cuerda de algodón de torsión simple de 3 mm",
      alt: "Hojas de macramé color marfil suspendidas de una barra de madera",
    },
    "woven-lantern-cover": {
      title: "Funda tejida de macramé para farol",
      level: "Intermedio",
      description:
        "Envuelve un farol de cristal con un patrón calado para lograr un brillo suave y cálido.",
      material: "Cuerda de algodón trenzado de 3 mm",
      alt: "Farol de cristal iluminado envuelto en macramé color marfil",
    },
    "sculptural-leaf-tapestry": {
      title: "Tapiz escultórico de hojas",
      level: "Avanzado",
      description:
        "Crea profundidad y movimiento con hojas superpuestas en tonos oliva, arena y marfil.",
      material: "Cuerda de algodón de torsión simple de 4 mm",
      alt: "Tapiz de hojas de macramé superpuestas en oliva y marfil",
    },
  },
};

export type Tutorial = (typeof tutorialCatalog)[number] & TutorialCopy;

export function getTutorials(locale: Locale): Tutorial[] {
  return tutorialCatalog.map((tutorial) => ({
    ...tutorial,
    ...tutorialCopy[locale][tutorial.slug],
  }));
}

export function getTutorial(locale: Locale, slug: string) {
  return getTutorials(locale).find((tutorial) => tutorial.slug === slug);
}
