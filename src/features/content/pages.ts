// Content for the info pages. Bracketed text is waiting on the client.

export type ContentPage = {
  slug: string;
  title: string;
  intro: string;
  sections?: Array<{ heading: string; body: string }>;
  faqs?: Array<{ q: string; a: string }>;
};

export const PAGES: ContentPage[] = [
  {
    slug: "about",
    title: "About Upscale",
    intro: "Utility pieces built for the work and cut to be seen.",
    sections: [
      { heading: "The clothes", body: "[Brand story from the client: who Upscale is for, where the pieces are made, and how each drop comes together.]" },
    ],
  },
  {
    slug: "faq",
    title: "Questions",
    intro: "The short answers. Anything else, write to us.",
    faqs: [
      { q: "Where do you ship?", a: "Nigeria, the United States, Canada and Europe. [Delivery windows per region from client.]" },
      { q: "Do I need an account?", a: "No. You can check out as a guest. An account, made with just your email, keeps your orders and saved addresses in one place." },
      { q: "Which currencies can I pay in?", a: "Prices show in US dollars or naira. Cards are charged in USD or NGN; if your card is in another currency, your bank converts it." },
      { q: "How do I track my order?", a: "Your order code (it starts with UP-) is in your confirmation email. The “View your order” button in that email shows its status, and once it ships we email you the tracking link. With an account, every order you’ve placed with that email is under Your account." },
      { q: "Can I return something?", a: "[Returns policy from client.]" },
      { q: "How do sizes run?", a: "Each product page has a size guide. [Fit notes from client.]" },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping & returns",
    intro: "[Zones, rates and delivery windows from client.]",
    sections: [
      { heading: "Shipping", body: "[Rates and delivery windows for Nigeria, North America and Europe.]" },
      { heading: "Duties", body: "[Who pays import duties outside Nigeria.]" },
      { heading: "Returns", body: "[Returns window, condition and how to start a return.]" },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    intro: "[Privacy policy from client's legal counsel.]",
  },
  {
    slug: "terms",
    title: "Terms & conditions",
    intro: "[Terms of sale from client's legal counsel.]",
  },
];

export const getPage = (slug: string) => PAGES.find((p) => p.slug === slug);
