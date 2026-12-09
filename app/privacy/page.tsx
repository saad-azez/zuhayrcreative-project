import type { Metadata } from "next";
import { pageMetadata } from "../lib/seo";
import { COMPANY } from "../lib/company";
import LegalPage, { LEGAL, type LegalSection } from "../components/LegalPage";

export const metadata: Metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy Policy",
  description:
    "How Zuhayr Creative collects, uses, shares and protects personal data sent through its website, the rights you have over it, and what the website stores in your browser.",
});

/**
 * Privacy Policy for this website (effective 8 Dec 2026; Configuration Kits
 * LEG-01, LEG-04, LEG-31).
 *
 * In the shape of the client portal's approved policy, with THIS website's
 * facts only, each checked on 8 Dec 2026:
 *  - the contact form sends name, e-mail, company and message
 *    (app/contact/actions.ts) through Resend to the studio's mailbox at Google;
 *  - a role is applied for by e-mail (CareerGallery's mailto link);
 *  - the live site set no cookies and left nothing in local or session
 *    storage across five pages, and contacted only assets.unicorn.studio and
 *    cdn.jsdelivr.net besides itself (film-tools/storage-check.mjs);
 *  - the code can keep one marker in session storage (AtelierWindow).
 * Change what the code does, and this page changes with it. Clauses 1, 7.2,
 * 7.3, 9 and 12 use the portal's words so the two cannot disagree.
 */
const officer = `The Privacy Officer, ${COMPANY.legalName}, ${COMPANY.address.full}`;

const SECTIONS: LegalSection[] = [
  {
    title: "1. Who we are",
    paras: [
      `1.1 ${COMPANY.name} is a trading name of ${LEGAL.who}. ${COMPANY.legalName} is the data user (and, under United Kingdom and European Union law, the controller) of the personal data described in this policy.`,
      `1.2 Requests and questions about personal data go to: ${officer}, or [[support]].`,
    ],
  },
  {
    title: "2. Who this policy covers",
    paras: [
      `This policy covers visitors to the Website, people who send us an enquiry through it, and people who apply to us for a role. Clients who use the ${COMPANY.name} client portal are covered by the portal's own privacy policy.`,
    ],
  },
  {
    title: "3. The personal data we collect",
    items: [
      `Enquiries: if you write to us through the contact form, your name, your e-mail address, your organisation if you give it, and your message.`,
      `Applications: if you apply for a role, you do so by e-mail, and we receive what you choose to send us.`,
      `Technical data: when your browser loads the Website, the servers that deliver it receive your internet address and details of your browser, as every web server does. We do not use this to identify you.`,
    ],
    after: [
      `We collect no payment details. No payment is taken on the Website, and card details are never typed into it.`,
    ],
  },
  {
    title: "4. Whether you have to provide it",
    paras: [
      `A name and an e-mail address are obligatory if you want us to answer an enquiry. Without them we cannot reply to you. Everything else is voluntary.`,
    ],
  },
  {
    title: "5. Where the data comes from",
    paras: [
      `It comes from you. Technical data is created automatically when your browser loads the Website.`,
    ],
  },
  {
    title: "6. Why we use it, and on what basis",
    items: [
      `To answer your enquiry and to prepare a proposal for the work you ask about. Basis: steps taken at your request before a contract, and our legitimate interests.`,
      `To consider an application for a role. Basis: steps taken at your request, and our legitimate interests.`,
      `To keep the Website secure and to prevent misuse of the contact form. Basis: our legitimate interests.`,
    ],
    after: [
      `We do not sell personal data, and we do not use it for advertising or for decisions made solely by automated means.`,
    ],
  },
  {
    title: "7. Direct marketing",
    paras: [
      `7.1 We use the details you send us through the Website to answer you. We do not use them to send you marketing unless you have consented.`,
      `7.2 You may ask us to stop at any time, free of charge, by replying to any message or writing to [[support]]. We will stop and delete your details.`,
      `7.3 We do not give personal data to anyone else for their own marketing.`,
    ],
  },
  {
    title: "8. Who we share it with",
    paras: [`We share personal data only with these classes of recipient, and only as far as each needs it:`],
    items: [
      `Vercel, which hosts and serves the Website;`,
      `Resend, which delivers the contact form's message to our mailbox;`,
      `Google, which provides our e-mail;`,
      `Unicorn Studio and jsDelivr, which deliver parts of the Website's moving backgrounds to your browser and so receive your internet address when a page loads;`,
      `our professional advisers, such as accountants and lawyers, under duties of confidentiality;`,
      `courts, regulators and law enforcement bodies, where the law requires it;`,
      `a buyer of, or successor to, our business, under the same commitments as this policy.`,
    ],
  },
  {
    title: "9. Transfers outside Hong Kong",
    paras: [
      `The providers named in clause 8 operate in the United States and in other countries, so personal data may be transferred to, and stored in, places outside Hong Kong and outside your own country. Each provider handles it under its own data processing terms, and we take reasonable steps to see that it is protected to a standard comparable to this policy.`,
    ],
  },
  {
    title: "10. How long we keep it",
    paras: [
      `Enquiries and applications are kept until we delete them, or until you ask us to. If you become a client, the client portal's privacy policy says how long client records are kept.`,
    ],
  },
  {
    title: "11. How we protect it",
    paras: [
      `The Website is served only over encrypted connections. Enquiries and applications are held in our business e-mail account, and access to them is limited to the people on our team who need it. No system can be guaranteed to be completely secure. If a breach affects your personal data, we will tell you and the regulator as the law requires.`,
    ],
  },
  {
    title: "12. Your rights",
    paras: [
      `12.1 You may ask us to confirm whether we hold personal data about you, to give you a copy of it and to correct it. You may also ask us to delete it, to stop using it for a particular purpose, including direct marketing, or to withdraw a consent you have given.`,
      `12.2 Write to the Privacy Officer at the address in clause 1.2. We reply within 30 days. We do not normally charge for a request. If a request is repeated or clearly excessive, we may charge a reasonable fee, as the PDPO allows, and we will tell you before we do.`,
      `12.3 If you are not satisfied with our answer, you may complain to the Office of the Privacy Commissioner for Personal Data, Hong Kong (pcpd.org.hk). If you are in the United Kingdom you may complain to the Information Commissioner's Office (ico.org.uk), and if you are in the European Union, to your national data protection authority.`,
    ],
  },
  {
    title: "13. Children",
    paras: [
      `The Website and our services are for businesses. They are not directed at anyone under 18, and we do not knowingly collect personal data from children.`,
    ],
  },
  {
    title: "14. Cookies and similar storage",
    paras: [
      `14.1 The Website sets no cookies. It uses no analytics, no advertising trackers and no third-party tracking of any kind, and we do not build profiles of the people who visit it. That is why you do not see a cookie banner.`,
      `14.2 The Website may keep a small marker in your browser's session storage, for example to remember that an introduction has already been shown. It holds no personal data, it is not sent to anyone, and it is cleared when you close the tab.`,
      `14.3 Parts of the Website's moving backgrounds are delivered by Unicorn Studio (assets.unicorn.studio) and jsDelivr (cdn.jsdelivr.net). They receive your internet address when a page loads. They set no cookies through the Website.`,
      `14.4 You can block or delete cookies and site storage in your browser's settings. The Website works without them.`,
    ],
  },
  {
    title: "15. Changes to this policy",
    paras: [
      `When we start handling personal data in a new way, this policy changes first, and the effective date at the top changes with it.`,
    ],
  },
  {
    title: "16. Contact",
    paras: [officer, `[[support]] · [[phone]]`],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      effective="Effective 8 December 2026"
      intro={`This Privacy Policy explains how ${COMPANY.name} collects, uses, shares and protects personal data through its website at ${LEGAL.site} (the "Website"), and the rights you have over it. It is written to meet the Personal Data (Privacy) Ordinance (Cap. 486) of Hong Kong (the "PDPO") and also serves as our Personal Information Collection Statement. Where the data protection laws of the United Kingdom or the European Union apply to you, it describes your rights under those laws as well.`}
      sections={SECTIONS}
    />
  );
}
