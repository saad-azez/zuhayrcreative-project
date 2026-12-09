import type { Metadata } from "next";
import { pageMetadata } from "../lib/seo";
import { COMPANY } from "../lib/company";
import LegalPage, { LEGAL, type LegalSection } from "../components/LegalPage";

export const metadata: Metadata = pageMetadata({
  path: "/terms",
  title: "Terms of Use",
  description:
    "The terms on which you may use the Zuhayr Creative website: who operates it, what it is for, intellectual property, acceptable use, liability and governing law.",
});

/**
 * Website Terms of Use (effective 8 Dec 2026; Configuration Kits LEG-31).
 *
 * This website sells nothing and takes no payment, so these are terms for
 * USING THE WEBSITE only. The terms on which the studio does work for clients
 * are the client portal's Terms of Service, which this page points to and
 * does not repeat. Clauses 1, 7.1, 10 and 11 use the portal's approved words
 * (its clauses 1, 10.1, 13.4 to 13.6 and 14) so the two cannot disagree: when
 * one changes, change the other.
 */
const SECTIONS: LegalSection[] = [
  {
    title: "1. Who we are",
    paras: [
      `1.1 ${COMPANY.name} is a trading name of ${LEGAL.who} ("${COMPANY.name}", "we", "us", "our").`,
      `1.2 You can reach us at [[support]] or by phone: [[phone]].`,
    ],
  },
  {
    title: "2. Using this Website",
    paras: [
      `2.1 The Website is provided for general information about ${COMPANY.name} and its work. Nothing on it is advice on which you should rely.`,
      `2.2 We take reasonable care to keep the Website accurate and up to date, but we do not promise that it is complete, accurate or free from errors.`,
      `2.3 We may change, suspend or withdraw the Website, or any part of it, at any time and without notice.`,
    ],
  },
  {
    title: "3. Our services",
    paras: [
      `3.1 Nothing on the Website is an offer capable of acceptance. The Website shows no prices and takes no payment.`,
      `3.2 We provide services only under a written proposal that we issue and the client accepts, and under our Terms of Service, which are provided with that proposal.`,
      `3.3 Sending us an enquiry through the Website does not create a contract between us.`,
    ],
  },
  {
    title: "4. Intellectual property",
    paras: [
      `4.1 The Website, its design, its text, its images, its software and our names and marks belong to ${COMPANY.legalName} or its licensors. All rights are reserved.`,
      `4.2 Work shown on the Website that was made for a client, and the names and marks of that client, belong to their owners and are shown with permission.`,
      `4.3 You may view the Website and share links to it for your own lawful purposes. You may not copy, reproduce, republish or adapt any part of it for commercial purposes without our written consent.`,
    ],
  },
  {
    title: "5. Acceptable use",
    paras: [`You must not:`],
    items: [
      `use the Website in any way that is unlawful or fraudulent;`,
      `attempt to gain unauthorised access to the Website, to the servers that deliver it or to any system connected to it;`,
      `introduce viruses or other harmful material, or attack the Website by any means, including a denial-of-service attack;`,
      `use automated means to copy or extract its content in bulk, other than a search or answer engine indexing it in the ordinary way; or`,
      `use the contact form to send unsolicited advertising or harmful files.`,
    ],
  },
  {
    title: "6. Links to other websites",
    paras: [
      `6.1 The Website links to websites operated by others, including websites we have built for clients. We do not control those websites and are not responsible for their content or for how they handle personal data.`,
      `6.2 A link does not mean that we endorse the website it leads to.`,
    ],
  },
  {
    title: "7. Liability",
    paras: [
      `7.1 Nothing in these Terms limits or excludes liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be limited or excluded by law.`,
      `7.2 Subject to clause 7.1, the Website is provided as it is, and we give no warranty about it.`,
      `7.3 Subject to clause 7.1, we are not liable for any loss or damage arising out of or in connection with the use of, or the inability to use, the Website, including loss of profit, revenue, business, goodwill or data and any indirect or consequential loss.`,
      `7.4 Our liability to clients for the services we provide is set out in our Terms of Service, not in these Terms.`,
    ],
  },
  {
    title: "8. Privacy",
    paras: [
      `Our [[privacy]] explains how we handle personal data sent to us through the Website, and what the Website stores in your browser.`,
    ],
  },
  {
    title: "9. Changes to these Terms",
    paras: [
      `We may change these Terms. The date from which the current Terms apply is always shown at the top of this page. By continuing to use the Website after a change, you agree to the Terms as changed.`,
    ],
  },
  {
    title: "10. General",
    paras: [
      `10.1 If any part of these Terms is found to be unenforceable, the rest continues in effect.`,
      `10.2 A delay in enforcing a right is not a waiver of it.`,
      `10.3 A person who is not a party to these Terms has no right under the Contracts (Rights of Third Parties) Ordinance (Cap. 623) to enforce any of them.`,
    ],
  },
  {
    title: "11. Governing law and jurisdiction",
    paras: [
      `11.1 These Terms are governed by the laws of the Hong Kong Special Administrative Region (Hong Kong SAR), where the company is incorporated.`,
      `11.2 The courts of Hong Kong SAR have exclusive jurisdiction over any dispute arising out of or in connection with these Terms or the use of the Website.`,
    ],
  },
  {
    title: "12. Contact",
    paras: [`${COMPANY.legalName}, ${COMPANY.address.full}`, `[[support]] · [[phone]]`],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      effective="Effective 8 December 2026"
      intro={`These Terms of Use (the "Terms") set out the basis on which you may use the ${COMPANY.name} website at ${LEGAL.site} (the "Website"). By using the Website, you agree to these Terms. If you do not agree to them, please do not use the Website.`}
      sections={SECTIONS}
    />
  );
}
