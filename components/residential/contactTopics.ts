// Links like /contact?about=portfolio open the contact form with these questions already in the
// message box. Used instead of mailto: links, which do nothing without an email app (2026-12-24).
export const contactTopics = {
  portfolio: "Quote for several properties\n\nCompany:\nNumber of properties:\nAreas or ZIP codes:\nCans per property (about):\n",
  community: "Trash can valet for our community\n\nCommunity name and city:\nNumber of homes interested:\nTrash day:\nRules about cans:\n",
  referral: "Trash help for someone I know\n\nCity or ZIP code:\nWho should we contact, and how:\n",
  insurance: "Insurance certificate request\n\nCompany:\nCertificate holder name and address, if needed:\n",
};

export type ContactTopic = keyof typeof contactTopics;
export const contactHref = (topic: ContactTopic) => `/contact?about=${topic}`;
export const topicMessage = (topic: unknown) =>
  typeof topic === "string" && Object.hasOwn(contactTopics, topic) ? contactTopics[topic as ContactTopic] : undefined;
