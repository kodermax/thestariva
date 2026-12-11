import type { LessonTranslations, MasterclassTranslations } from "../schema";

/**
 * Content for the masterclass import, translated from the legacy Russian
 * catalog (`workshops_202612051120.json`). English is the default locale and
 * lives in the base columns; other languages go into `translations`.
 *
 * Prices are in USD cents, converted from the legacy RUB prices
 * (690 RUB -> $9, 990 RUB -> $12) — adjust them in the admin as needed.
 *
 * Dropped on purpose: `ozon_url` and `brief.shops` (Russia-only shops).
 * Legacy `boosty_url` values are not in this translated snapshot; set them
 * in the admin or add them here as `boostyUrl`. The PDF briefs referenced in
 * `materialFiles` are still Russian-language documents and need re-creation.
 */

export interface ImportLesson {
  sortOrder: number;
  free: boolean;
  durationSec: number;
  legacyVideoKey: string;
  /** English title — the base column value. */
  title: string;
  translations: LessonTranslations;
}

export interface ImportMasterclass {
  slug: string;
  status: "draft" | "published";
  category: "clothing" | "interior" | "accessories" | "decor" | "other";
  level: "beginner" | "intermediate" | "advanced";
  priceCents: number;
  currency: string;
  featured: boolean;
  sortOrder: number;
  releaseAt: Date | null;
  /** Omitted on re-import so links managed in the admin are not overwritten. */
  boostyUrl?: string | null;
  supportChatUrl: string | null;
  coverUrl: string;
  title: string;
  subtitle: string;
  description: string;
  whatYouLearn: string[];
  materials: string[];
  materialFiles: { key: string; label: string }[];
  briefHowTo: string;
  briefOutro: string;
  briefImageUrl: string | null;
  translations: MasterclassTranslations;
  lessons: ImportLesson[];
}

const TREE_WYL = {
  en: [
    "Choosing the cord and calculating the length for your tree size",
    "Basic macramé knots: square, rep and double square knots",
    "Weaving the crown in tiers and shaping the silhouette",
    "How to decorate and arrange the tree on the wall",
  ],
  fr: [
    "Choisir le cordon et calculer le métrage selon la taille du sapin",
    "Les nœuds de macramé de base : nœud plat, nœud de reps et double nœud plat",
    "Le tressage de la couronne par étages et la formation de la silhouette",
    "Comment décorer et installer le sapin au mur",
  ],
  es: [
    "Elección de la cuerda y cálculo del metraje según el tamaño del árbol",
    "Nudos básicos de macramé: nudo plano, nudo de reps y nudo plano doble",
    "Tejido de la copa por niveles y formación de la silueta",
    "Cómo decorar y colocar el árbol en la pared",
  ],
  ru: [
    "Подбор шнура и расчёт метража под нужный размер ёлки",
    "Базовые узлы макраме: квадратный, репсовый, двойной плоский",
    "Плетение кроны ярусами и формирование силуэта",
    "Как украсить и оформить ёлку на стене",
  ],
};

const TREE_BRIEF_HOW_TO = {
  en: "You can weave the tree on a horizontal surface, such as a table, or vertically, with the base fixed to the wall.",
  fr: "Vous pouvez tresser le sapin sur une surface horizontale, par exemple une table, ou verticalement, en fixant la base au mur.",
  es: "Puedes tejer el árbol sobre una superficie horizontal, como una mesa, o en vertical, fijando la base a la pared.",
  ru: "Плести ёлку можно на горизонтальной поверхности, например на столе, или вертикально, закрепив основу на стене.",
};

const TREE_BRIEF_OUTRO = {
  en: "You can weave the tree not only for yourself but also as a gift — surprise friends, family and colleagues with an unusual piece of Christmas décor.\nHappy crafting!",
  fr: "Vous pouvez tresser le sapin non seulement pour vous, mais aussi en cadeau — surprenez vos amis, vos proches et vos collègues avec une décoration de Noël originale.\nBonnes créations !",
  es: "Puedes tejer el árbol no solo para ti, sino también como regalo — sorprende a amigos, familiares y compañeros con una decoración navideña original.\n¡Feliz creación!",
  ru: "Ёлку можно сплести не только для себя, но и в подарок — удивите друзей, близких и коллег необычным новогодним декором.\nПриятного творчества!",
};

export const masterclassesToImport: ImportMasterclass[] = [
  {
    slug: "poyas-makrame-serdce",
    status: "published",
    category: "clothing",
    level: "beginner",
    priceCents: 0,
    currency: "USD",
    featured: true,
    sortOrder: 0,
    releaseAt: null,
    supportChatUrl: null,
    coverUrl:
      "https://cdn.stariva.ru/workshops/poyas-makrame-serdce/2e49bd3d6fa5b677.jpg",
    title: 'Macramé "Heart" Belt',
    subtitle: "Free masterclass: a woven belt with a heart pattern",
    description:
      "I created this free masterclass as an introduction to macramé: weave a belt with a heart pattern in a single video lesson. It’s a great way to try the technique before committing to a bigger course.",
    whatYouLearn: [
      "Basic macramé knots for a belt",
      "Weaving the heart pattern",
      "Keeping an even cord tension",
      "Finishing the ends and ties",
    ],
    materials: [
      "Cotton cord, 3 mm — 15 m",
      "A ring or buckle for the belt",
      "Scissors",
      "A fringe comb",
    ],
    materialFiles: [],
    briefHowTo: "",
    briefOutro: "",
    briefImageUrl: null,
    translations: {
      fr: {
        title: "Ceinture en macramé « Cœur »",
        subtitle:
          "Masterclass gratuite : une ceinture tressée avec un motif en cœur",
        description:
          "J’ai créé cette masterclass gratuite pour vous faire découvrir le macramé : tressez une ceinture avec un motif en cœur en une seule leçon vidéo. C’est une bonne façon d’essayer la technique avant de vous lancer dans un cours plus complet.",
        whatYouLearn: [
          "Les nœuds de macramé de base pour une ceinture",
          "Le tressage du motif en cœur",
          "Une tension régulière du fil",
          "La finition des extrémités et des attaches",
        ],
        materials: [
          "Cordon en coton de 3 mm — 15 m",
          "Un anneau ou une boucle pour la ceinture",
          "Des ciseaux",
          "Un peigne à franges",
        ],
      },
      es: {
        title: "Cinturón de macramé «Corazón»",
        subtitle:
          "Masterclass gratuita: un cinturón trenzado con un patrón de corazón",
        description:
          "Creé esta masterclass gratuita para que conozcas el macramé: teje un cinturón con un patrón de corazón en una sola lección en vídeo. Es una buena forma de probar la técnica antes de empezar un curso más largo.",
        whatYouLearn: [
          "Nudos básicos de macramé para un cinturón",
          "Tejido del patrón de corazón",
          "Tensión uniforme del hilo",
          "Acabado de los extremos y los lazos",
        ],
        materials: [
          "Cuerda de algodón de 3 mm — 15 m",
          "Un anillo o una hebilla para el cinturón",
          "Tijeras",
          "Un peine para flecos",
        ],
      },
      ru: {
        title: "Пояс макраме «Сердце»",
        subtitle: "Бесплатный мастер-класс: плетёный пояс с узором-сердцем",
        description:
          "Бесплатный мастер-класс для знакомства с макраме: сплетите пояс с узором-сердцем за один видеоурок. Хорошее начало, чтобы попробовать технику, прежде чем браться за курс побольше.",
        whatYouLearn: [
          "Базовые узлы макраме для пояса",
          "Плетение узора-сердца",
          "Равномерное натяжение нити",
          "Финишная обработка концов и завязки",
        ],
        materials: [
          "Хлопковый шнур 3 мм — 15 м",
          "Кольцо или пряжка для пояса",
          "Ножницы",
          "Расчёска для бахромы",
        ],
      },
    },
    lessons: [
      {
        sortOrder: 0,
        free: true,
        durationSec: 960,
        legacyVideoKey:
          "workshops/poyas-makrame-serdce/poyas-makrame-serdce-1.mp4",
        title: 'Weaving the "Heart" Belt',
        translations: {
          fr: { title: "Tressage de la ceinture « Cœur »" },
          es: { title: "Tejido del cinturón «Corazón»" },
          ru: { title: "Плетение пояса «Сердце»" },
        },
      },
    ],
  },
  {
    slug: "elka-makrame",
    status: "published",
    category: "interior",
    level: "intermediate",
    priceCents: 900,
    currency: "USD",
    featured: false,
    sortOrder: 0,
    releaseAt: new Date("2026-10-20T07:00:00.000Z"),
    supportChatUrl: "https://t.me/+nzXZQ0mgbok1ZjZi",
    coverUrl:
      "https://cdn.stariva.ru/site/images/elka/masterclass-elka-makrame-mk.webp",
    title: "Macramé Christmas Tree 50 × 110 cm",
    subtitle: "Macramé video lessons: weave a wall Christmas tree step by step",
    description:
      "I’ll show you step by step how to weave a 50 × 110 cm Christmas tree — from choosing the cord to a finished wall hanging.",
    whatYouLearn: TREE_WYL.en,
    materials: [
      "Cotton cord — 100 m, 5 mm thick",
      "A wooden dowel (round rod) for the base — 45–50 cm long, 20 mm in diameter",
      "A wooden star — 6–7 cm",
      "Wooden beads with a wide hole — 14–16 mm in diameter",
      "Scissors, a measuring tape and masking tape",
    ],
    materialFiles: [
      {
        key: "workshops/elka-makrame/materials/brief-elka-makrame-b3402d9731.pdf",
        label: "Macramé tree brief (PDF)",
      },
    ],
    briefHowTo: TREE_BRIEF_HOW_TO.en,
    briefOutro: TREE_BRIEF_OUTRO.en,
    briefImageUrl:
      "https://cdn.stariva.ru/products/1d378ba4-a265-4299-ae3c-4270e96b20ff/359d0bb36106e099.jpg",
    translations: {
      fr: {
        title: "Sapin de Noël en macramé 50 × 110 cm",
        subtitle: "Leçons vidéo de macramé : tressez un sapin mural pas à pas",
        description:
          "Je vous montre pas à pas comment tresser un sapin de 50 × 110 cm — du choix du cordon jusqu’au panneau mural terminé.",
        whatYouLearn: TREE_WYL.fr,
        materials: [
          "Cordon en coton — 100 m, 5 mm d'épaisseur",
          "Une baguette en bois (rondin) pour la base — 45–50 cm de long, 20 mm de diamètre",
          "Une étoile en bois — 6–7 cm",
          "Des perles en bois à large trou — 14–16 mm de diamètre",
          "Ciseaux, mètre ruban et ruban de masquage",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.fr,
        briefOutro: TREE_BRIEF_OUTRO.fr,
      },
      es: {
        title: "Árbol de Navidad de macramé 50 × 110 cm",
        subtitle:
          "Lecciones en vídeo de macramé: teje un árbol de pared paso a paso",
        description:
          "Te muestro paso a paso cómo tejer un árbol de 50 × 110 cm — desde la elección de la cuerda hasta el panel de pared terminado.",
        whatYouLearn: TREE_WYL.es,
        materials: [
          "Cuerda de algodón — 100 m, 5 mm de grosor",
          "Una varilla de madera (redondo) para la base — 45–50 cm de largo, 20 mm de diámetro",
          "Una estrella de madera — 6–7 cm",
          "Cuentas de madera con agujero ancho — 14–16 mm de diámetro",
          "Tijeras, cinta métrica y cinta de pintor",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.es,
        briefOutro: TREE_BRIEF_OUTRO.es,
      },
      ru: {
        title: "Ёлка макраме 50 × 110 см",
        subtitle: "Видеоуроки макраме: плетём ёлку на стену шаг за шагом",
        description:
          "Ольга шаг за шагом покажет, как сплести ёлку 50 × 110 см — от выбора шнура до готового панно на стене.",
        whatYouLearn: TREE_WYL.ru,
        materials: [
          "Хлопковый шнур — 100 м, толщина 5 мм",
          "Деревянная палочка (круглый погонаж) для основы — длина 45–50 см, диаметр 20 мм",
          "Деревянная звезда — 6–7 см",
          "Деревянные бусины с широким отверстием — диаметр 14–16 мм",
          "Ножницы, сантиметровая лента, малярный скотч",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.ru,
        briefOutro: TREE_BRIEF_OUTRO.ru,
      },
    },
    lessons: [
      {
        sortOrder: 0,
        free: false,
        durationSec: 3067,
        legacyVideoKey: "workshops/elka-makrame/l-5a74e194-2e6dea7c24.mp4",
        title: "Part 1",
        translations: {
          fr: { title: "Partie 1" },
          es: { title: "Parte 1" },
          ru: { title: "1-я часть" },
        },
      },
      {
        sortOrder: 1,
        free: false,
        durationSec: 2854,
        legacyVideoKey: "workshops/elka-makrame/l-5c72a5c3-6cc65e1404.mp4",
        title: "Part 2",
        translations: {
          fr: { title: "Partie 2" },
          es: { title: "Parte 2" },
          ru: { title: "2-я часть" },
        },
      },
      {
        sortOrder: 2,
        free: false,
        durationSec: 2489,
        legacyVideoKey: "workshops/elka-makrame/l-2f50e18f-3aa349b641.mp4",
        title: "Part 3",
        translations: {
          fr: { title: "Partie 3" },
          es: { title: "Parte 3" },
          ru: { title: "3-я часть" },
        },
      },
    ],
  },
  {
    slug: "elka-makrame-bolshaya",
    status: "published",
    category: "interior",
    level: "intermediate",
    priceCents: 1200,
    currency: "USD",
    featured: false,
    sortOrder: 0,
    releaseAt: new Date("2026-11-03T07:00:00.000Z"),
    supportChatUrl: "https://t.me/+nzXZQ0mgbok1ZjZi",
    coverUrl:
      "https://cdn.stariva.ru/workshops/elka-makrame-bolshaya/b6e64647f5521e02.jpg",
    title: "Large Macramé Christmas Tree 75 × 150 cm",
    subtitle: "Video lessons: weave a large wall Christmas tree step by step",
    description:
      "A follow-up to my macramé Christmas tree masterclass: I guide you step by step as you weave a large 75 × 150 cm tree — for a living room or a festive photo zone.",
    whatYouLearn: TREE_WYL.en,
    materials: [
      "Cotton macramé cord — thickness, colour and length are in the PDF brief of the masterclass",
      "A wooden dowel or a straight branch for hanging — size in the PDF brief",
      "Sharp scissors",
      "A measuring tape or a long ruler",
      "A hook or hanger to hang the base while weaving",
      "Optional: small ornaments and string lights to decorate the tree",
    ],
    materialFiles: [
      {
        key: "workshops/elka-makrame-bolshaya/materials/Bolshaya-elka-makrame-brief-bd35000244.pdf",
        label: "Large macramé tree brief (PDF)",
      },
    ],
    briefHowTo: TREE_BRIEF_HOW_TO.en,
    briefOutro: TREE_BRIEF_OUTRO.en,
    briefImageUrl:
      "https://cdn.stariva.ru/workshops/elka-makrame-bolshaya/b6e64647f5521e02.jpg",
    translations: {
      fr: {
        title: "Grand sapin de Noël en macramé 75 × 150 cm",
        subtitle: "Leçons vidéo : tressez un grand sapin mural pas à pas",
        description:
          "La suite de ma masterclass du sapin en macramé : je vous guide pas à pas pour tresser un grand sapin de 75 × 150 cm — pour un salon ou un coin photo festif.",
        whatYouLearn: TREE_WYL.fr,
        materials: [
          "Cordon en coton pour macramé — épaisseur, couleur et métrage dans la fiche PDF de la masterclass",
          "Une baguette en bois ou une branche droite pour la suspension — taille dans la fiche PDF",
          "Des ciseaux bien affûtés",
          "Un mètre ruban ou une longue règle",
          "Un crochet ou un cintre pour suspendre la base pendant le tressage",
          "En option : de petites décorations et une guirlande lumineuse pour décorer le sapin",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.fr,
        briefOutro: TREE_BRIEF_OUTRO.fr,
      },
      es: {
        title: "Árbol de Navidad de macramé grande 75 × 150 cm",
        subtitle: "Lecciones en vídeo: teje un gran árbol de pared paso a paso",
        description:
          "Continuación de mi masterclass del árbol de macramé: te guío paso a paso para tejer un árbol grande de 75 × 150 cm — para un salón o una zona de fotos festiva.",
        whatYouLearn: TREE_WYL.es,
        materials: [
          "Cuerda de algodón para macramé — grosor, color y metraje en la ficha PDF de la masterclass",
          "Una varilla de madera o una rama recta para colgar — tamaño en la ficha PDF",
          "Tijeras afiladas",
          "Una cinta métrica o una regla larga",
          "Un gancho o una percha para colgar la base mientras tejes",
          "Opcional: pequeños adornos y luces para decorar el árbol",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.es,
        briefOutro: TREE_BRIEF_OUTRO.es,
      },
      ru: {
        title: "Большая ёлка макраме 75 × 150 см",
        subtitle: "Видеоуроки: плетём большую ёлку на стену шаг за шагом",
        description:
          "Продолжение мастер-класса по ёлке макраме: плетём большую ёлку 75 × 150 см — для гостиной или праздничной фотозоны.",
        whatYouLearn: TREE_WYL.ru,
        materials: [
          "Хлопковый шнур для макраме — толщина, цвет и метраж в PDF-брифе к мастер-классу",
          "Деревянная палочка или ровная ветка для подвеса — размер в PDF-брифе",
          "Острые ножницы",
          "Сантиметровая лента или длинная линейка",
          "Крючок или вешалка, чтобы подвесить основу на время плетения",
          "По желанию: небольшие игрушки и гирлянда, чтобы украсить ёлку",
        ],
        briefHowTo: TREE_BRIEF_HOW_TO.ru,
        briefOutro: TREE_BRIEF_OUTRO.ru,
      },
    },
    lessons: [
      {
        sortOrder: 0,
        free: false,
        durationSec: 2555,
        legacyVideoKey:
          "workshops/elka-makrame-bolshaya/l-03078c11-8d77aeb76d.mp4",
        title: "Part 1",
        translations: {
          fr: { title: "Partie 1" },
          es: { title: "Parte 1" },
          ru: { title: "1-я часть" },
        },
      },
      {
        sortOrder: 1,
        free: false,
        durationSec: 2683,
        legacyVideoKey:
          "workshops/elka-makrame-bolshaya/l-ed0c90ea-222552e868.mp4",
        title: "Part 2",
        translations: {
          fr: { title: "Partie 2" },
          es: { title: "Parte 2" },
          ru: { title: "2-я часть" },
        },
      },
      {
        sortOrder: 2,
        free: false,
        durationSec: 2137,
        legacyVideoKey:
          "workshops/elka-makrame-bolshaya/l-29cebeb8-4f58d2fcb9.mp4",
        title: "Part 3",
        translations: {
          fr: { title: "Partie 3" },
          es: { title: "Parte 3" },
          ru: { title: "3-я часть" },
        },
      },
      {
        sortOrder: 3,
        free: false,
        durationSec: 2522,
        legacyVideoKey:
          "workshops/elka-makrame-bolshaya/l-da85a29b-7960589c08.mp4",
        title: "Part 4",
        translations: {
          fr: { title: "Partie 4" },
          es: { title: "Parte 4" },
          ru: { title: "4-я часть" },
        },
      },
      {
        sortOrder: 4,
        free: false,
        durationSec: 1958,
        legacyVideoKey:
          "workshops/elka-makrame-bolshaya/l-b5c52b95-cff16a44ec.mp4",
        title: "Part 5",
        translations: {
          fr: { title: "Partie 5" },
          es: { title: "Parte 5" },
          ru: { title: "5-я часть" },
        },
      },
    ],
  },
];
