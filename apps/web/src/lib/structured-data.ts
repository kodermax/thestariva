import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SUPPORT_EMAIL } from "./site";

const organizationId = `${SITE_URL}/#organization`;
const websiteId = `${SITE_URL}/#website`;

export function organizationNode() {
  return {
    "@type": "Organization",
    "@id": organizationId,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    email: SUPPORT_EMAIL,
  };
}

export function websiteNode(locale: string) {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: SITE_URL,
    name: SITE_NAME,
    publisher: { "@id": organizationId },
    inLanguage: locale,
  };
}

export function productNode({
  name,
  description,
  image,
  price,
  currency,
  url,
}: {
  name: string;
  description: string;
  image: string;
  price: number;
  currency: string;
  url: string;
}) {
  return {
    "@type": "Product",
    name,
    description,
    image,
    brand: { "@id": organizationId },
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: currency,
      url,
    },
  };
}

export function breadcrumbNode(items: { name: string; item?: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, item }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      ...(item ? { item } : {}),
    })),
  };
}

/** Serialized `@graph` for a `<script type="application/ld+json">` element. */
export function structuredData(graph: object[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}
