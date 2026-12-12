// The home hero's campaign. Swap the image here when the client's shoot lands:
// drop the files in public/images/campaign/ and set the paths and sizes.
// `mobile` is an optional portrait crop; without it phones get the desktop
// image cropped around `focus`.

export type CampaignImage = { src: string; width: number; height: number };

export type Campaign = {
  image: { desktop: CampaignImage; mobile?: CampaignImage; alt: string; focus?: string } | null;
  eyebrow: string;
  title: string;
  links: Array<{ href: string; label: string }>;
};

export const campaign: Campaign = {
  // PLACEHOLDER: stock photo by mutecevvil on Pexels (Pexels License, free for
  // commercial use; photo 17037281). Swap for the client's campaign shoot.
  // Set to null to fall back to the patina field.
  image: {
    desktop: { src: "/images/campaign/hero.webp", width: 2400, height: 1500 },
    mobile: { src: "/images/campaign/hero-mobile.webp", width: 1200, height: 1800 },
    alt: "A model in an all-black zip hoodie, cargo trousers and white wraparound sunglasses, walking through a glass-walled room",
    focus: "38% 30%",
  },
  eyebrow: "Drop 001 · The Cactus Issue",
  title: "Anything can happen.",
  links: [
    { href: "/shop", label: "Shop the drop" },
    { href: "#look", label: "Discover the set" },
  ],
};
