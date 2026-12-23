// Content for the info pages, from the client. Bracketed text is waiting on
// the client. In a body, a blank line starts a new paragraph and lines that
// start with "- " make a list.

import { CONTACT_EMAIL } from "@/lib/market";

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
    title: "About ACH",
    intro:
      "Anything Can Happen (ACH) is a contemporary luxury fashion house built around creativity, individuality and the possibilities of design.",
    sections: [
      {
        heading: "Our story",
        body: "Rooted in cultural expression and guided by a modern approach to fashion, ACH explores the relationship between heritage, craftsmanship and contemporary living.\n\nWe believe clothing is more than what we wear. It is an expression of identity, perspective and imagination.",
      },
      {
        heading: "The house",
        body: "Through considered silhouettes, distinctive materials and thoughtful construction, the house creates pieces that bring together refined design and everyday expression.\n\nACH exists for those who appreciate individuality, value craftsmanship and understand that fashion is an ongoing conversation between where we come from and where we are going.\n\nAnything Can Happen.",
      },
    ],
  },
  {
    slug: "faq",
    title: "Questions",
    intro: "The short answers. Anything else, write to us.",
    faqs: [
      {
        q: "Where do you ship?",
        a: "Everything ships from Toronto, to Canada, the United States, Europe and Africa. Orders are processed within 2–4 business days, then take 3–7 business days in Canada, 5–10 in the United States and 7–15 elsewhere.",
      },
      { q: "Do I need an account?", a: "No. You can check out as a guest. An account, made with just your email, keeps your orders and saved addresses in one place." },
      { q: "Which currencies can I pay in?", a: "Prices show in Canadian dollars, US dollars or naira, and you’re charged in the one you check out in. If your card is in another currency, your bank converts it." },
      { q: "Do I pay duties or tax?", a: "Orders delivered in Canada include GST/HST at checkout. Outside Canada, any import duties and taxes are paid to the courier on delivery." },
      { q: "How do I track my order?", a: "Your order code (it starts with ACH-) is in your confirmation email. The “View your order” button in that email shows its status, and once it ships we email you the tracking link. With an account, every order you’ve placed with that email is under Your account." },
      { q: "Can I return something?", a: `Yes, within 14 days of receiving it, if it’s unworn and unused, in its original condition with tags and packaging, and with proof of purchase. Write to ${CONTACT_EMAIL} with your order code to start a return.` },
      { q: "How do sizes run?", a: "Each product page has a size guide. [Fit notes from client.]" },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping & returns",
    intro: "Every order is handled with care, from the moment it’s placed to the moment it arrives.",
    sections: [
      {
        heading: "Order processing",
        body: "Orders are processed within 2–4 business days, excluding weekends and public holidays.\n\nDuring collection launches, promotional periods or high-volume periods, processing may take longer.",
      },
      {
        heading: "Delivery times",
        body: "Every order ships from Toronto. Estimated delivery times begin after processing and dispatch:\n\n- Canada: 3–7 business days.\n- United States: 5–10 business days.\n- International: 7–15 business days.\n\nThese are estimates, not guaranteed delivery dates. Customs procedures and carrier delays may affect international shipments.",
      },
      {
        heading: "Shipping rates",
        body: "Shipping costs depend on the delivery destination, and the final cost is shown at checkout before you pay. Available destinations are shown at checkout too.",
      },
      {
        heading: "Duties and tax",
        body: "Orders delivered in Canada include GST/HST, shown at checkout. Outside Canada, any customs duties, import taxes or additional charges are paid by the customer, unless stated otherwise at checkout or required by law.",
      },
      {
        heading: "Shipping confirmation",
        body: "Once your order has been dispatched, you’ll receive a confirmation email with your tracking information, where available.\n\nACH is not responsible for delays caused by shipping carriers, customs inspections or circumstances beyond our control.",
      },
      {
        heading: "Returns",
        body: "If you’re not satisfied with your order, you may request a return within 14 days of receiving it, subject to the conditions below and applicable consumer protection laws. To qualify, items must be:\n\n- Unworn and unused.\n- In their original condition.\n- Returned with original tags and packaging.\n- Accompanied by proof of purchase.",
      },
      {
        heading: "Non-returnable items",
        body: "Where permitted by law, these may be excluded from returns:\n\n- Custom-made or personalised garments.\n- Items marked as final sale.\n- Items damaged through customer use.",
      },
      {
        heading: "Exchanges",
        body: "Exchanges are subject to product availability. Contact us to ask about available sizes or alternatives.",
      },
      {
        heading: "Refunds",
        body: "Once a returned item has been received and inspected, we’ll let you know the outcome. Approved refunds are issued to the original payment method; processing times vary by payment provider.",
      },
      {
        heading: "Damaged or incorrect orders",
        body: `If you receive an incorrect, defective or damaged item, contact us with your order code and photographs so we can help.\n\nFor all return and exchange enquiries: ${CONTACT_EMAIL}`,
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    intro: "ACH respects the privacy of its customers.",
    sections: [
      {
        heading: "What we collect",
        body: "Information collected through our website may include names, email addresses, shipping addresses, contact information and payment-related information.",
      },
      {
        heading: "How we use it",
        body: "- To process and fulfil orders.\n- To provide order updates.\n- To respond to customer enquiries.\n- To improve our website and shopping experience.\n- To send marketing communications where customers have consented.",
      },
      {
        heading: "Who we share it with",
        body: "ACH does not sell customers’ personal information.\n\nCustomer information may be shared with trusted service providers when necessary to process payments, fulfil deliveries or operate the website.",
      },
      {
        heading: "Your information",
        body: `Customers may contact ACH at ${CONTACT_EMAIL} to enquire about their personal information and applicable privacy rights.`,
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms & conditions",
    intro: "By accessing or purchasing from the ACH website, customers agree to these terms and conditions.",
    sections: [
      {
        heading: "Products and availability",
        body: "All products are subject to availability. ACH reserves the right to update product descriptions, prices and availability.",
      },
      {
        heading: "Pricing and payments",
        body: "All prices are displayed in the currency indicated on the website. Orders are subject to successful payment confirmation.",
      },
      {
        heading: "Order cancellation",
        body: "ACH reserves the right to review or cancel orders in cases of suspected fraudulent activity, payment issues or product availability concerns, subject to applicable law.",
      },
      {
        heading: "Intellectual property",
        body: "All ACH branding, designs, photographs, written content, logos and other original creative materials are protected by applicable intellectual property laws.\n\nNo material may be reproduced, distributed or used commercially without prior written permission from ACH.",
      },
      {
        heading: "Contact",
        body: `For questions about these terms, write to ${CONTACT_EMAIL}.`,
      },
    ],
  },
];

export const getPage = (slug: string) => PAGES.find((p) => p.slug === slug);
