const DEFAULT_IMAGE_URL =
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400";

const PRODUCT_IMAGE_MAP = [
  {
    keywords: ["ca phe den", "espresso", "americano"],
    url: "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=400",
  },
  {
    keywords: ["ca phe sua", "latte", "cappuccino", "capuccino"],
    url: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400",
  },
  {
    keywords: ["bac xiu", "flat white"],
    url: "https://images.unsplash.com/photo-1509785307050-d4066910ec1e?w=400",
  },
  {
    keywords: ["tra dao", "peach tea"],
    url: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=400",
  },
  {
    keywords: ["tra sua", "milk tea", "bubble"],
    url: "https://images.unsplash.com/photo-1525385133512-2f3bdd039054?w=400",
  },
  {
    keywords: ["matcha", "tra xanh"],
    url: "https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?w=400",
  },
  {
    keywords: ["cacao", "chocolate"],
    url: "https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400",
  },
  {
    keywords: ["nuoc ep", "juice"],
    url: "https://images.unsplash.com/photo-1497534446932-c925b458314e?w=400",
  },
  {
    keywords: ["soda", "sparkling"],
    url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400",
  },
  {
    keywords: ["tra", "tea"],
    url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400",
  },
];

const normalizeName = (value) =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đ]/g, "d")
    .replace(/[Đ]/g, "D")
    .toLowerCase();

export const getProductImageUrl = (name, fallbackUrl = DEFAULT_IMAGE_URL) => {
  const normalized = normalizeName(name);
  if (!normalized) return fallbackUrl;

  const matched = PRODUCT_IMAGE_MAP.find((entry) =>
    entry.keywords.some((keyword) => normalized.includes(keyword)),
  );

  return matched ? matched.url : fallbackUrl;
};
