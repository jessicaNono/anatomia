import type { Locale } from "../features/technical-demo/anatomyData";
import { Icon } from "./Icon";

const donationCopy = {
  fr: { label: "Faire un don", short: "Don", details: "Faire un don via PayPal pour soutenir le développement d’Anatomia (nouvel onglet)" },
  en: { label: "Donate", short: "Donate", details: "Donate via PayPal to support Anatomia’s development (new tab)" },
  de: { label: "Spenden", short: "Spende", details: "Per PayPal für die Entwicklung von Anatomia spenden (neuer Tab)" },
} satisfies Record<Locale, { label: string; short: string; details: string }>;

export function DonateLink({ locale }: { locale: Locale }) {
  const recipient = process.env.NEXT_PUBLIC_PAYPAL_DONATION_RECIPIENT?.trim();
  if (!recipient) return null;

  const donateUrl = new URL("https://www.paypal.com/donate/");
  donateUrl.search = new URLSearchParams({
    business: recipient,
    item_name: "Anatomia",
    currency_code: "EUR",
    no_recurring: "1",
  }).toString();

  const copy = donationCopy[locale];
  return <a className="donation-link" href={donateUrl.href} target="_blank" rel="noopener noreferrer"
    aria-label={copy.details} title={copy.details}>
    <span className="donation-heart" aria-hidden="true"><Icon name="heart" size={15} /></span>
    <span className="donation-label">{copy.label}</span>
    <span className="donation-short" aria-hidden="true">{copy.short}</span>
    <span className="donation-arrow" aria-hidden="true"><Icon name="arrowOut" size={14} /></span>
  </a>;
}
