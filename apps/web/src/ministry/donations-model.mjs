export const emptyDonations = { donorboxCampaignUrl: '', formHeight: 1000, bankAccounts: [], recipientNote: {}, receiptNote: {} };

export function donorboxLinks(value, locale = 'en') {
  if (typeof value !== 'string' || !value.trim()) return null;
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || !['donorbox.org', 'www.donorbox.org'].includes(url.hostname) || url.port || url.username || url.password) return null;
  const match = /^\/(?:embed\/)?([a-z0-9][a-z0-9_-]{0,149})\/?$/.exec(url.pathname);
  if (!match || ['embed', 'login', 'signup', 'dashboard', 'org_admin', 'nonprofit-blog', 'plans', 'privacy', 'terms'].includes(match[1])) return null;
  const language = locale === 'de' ? 'de' : 'en';
  return {
    campaignId: match[1],
    campaign: `https://donorbox.org/${match[1]}?language=${language}`,
    embed: `https://donorbox.org/embed/${match[1]}?language=${language}`,
    language,
  };
}

export const normalizeIban = value => typeof value === 'string' ? value.replace(/\s/g, '').toUpperCase() : '';
export const formatIban = value => normalizeIban(value).match(/.{1,4}/g)?.join(' ') || '';
export function validIban(value) {
  const iban = normalizeIban(value);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const lengths = { DE: 22, GR: 27, CH: 21, AT: 20 };
  if (lengths[iban.slice(0, 2)] && iban.length !== lengths[iban.slice(0, 2)]) return false;
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, letter => String(letter.charCodeAt(0) - 55));
  let remainder = 0;
  for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}
export function validateDonations(data) {
  const require = (condition, message) => { if (!condition) throw new Error(`Spenden: ${message}`); };
  require(data && typeof data === 'object' && !Array.isArray(data), 'Konfiguration fehlt.');
  require(typeof (data.donorboxCampaignUrl ?? '') === 'string', 'Donorbox-Link ist ungültig.');
  if (data.donorboxCampaignUrl?.trim()) require(Boolean(donorboxLinks(data.donorboxCampaignUrl)), 'Bitte einen HTTPS-Kampagnenlink von donorbox.org verwenden.');
  require(Number.isInteger(data.formHeight ?? 1000) && (data.formHeight ?? 1000) >= 700 && (data.formHeight ?? 1000) <= 1800, 'Formularhöhe muss zwischen 700 und 1800 liegen.');
  require(Array.isArray(data.bankAccounts ?? []), 'Bankverbindungen müssen eine Liste sein.');
  for (const [index, bank] of (data.bankAccounts ?? []).entries()) {
    const label = `Bankverbindung ${index + 1}`;
    require(bank && typeof bank === 'object' && !Array.isArray(bank), `${label} ist ungültig.`);
    for (const key of ['accountHolder', 'bankName']) require(typeof bank[key] === 'string' && bank[key].trim(), `${label}: Empfänger und Bankname sind erforderlich.`);
    require(validIban(bank.iban), `${label}: IBAN ist ungültig. Bitte mit der Bankverbindung des Empfängers vergleichen.`);
    for (const key of ['label', 'bic', 'reference']) require(bank[key] == null || typeof bank[key] === 'string', `${label}: Ein Textfeld ist ungültig.`);
    require(!bank.bic || /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/.test(bank.bic.replace(/\s/g, '').toUpperCase()), `${label}: BIC ist ungültig.`);
  }
  for (const key of ['recipientNote', 'receiptNote']) {
    const note = data[key] ?? {};
    require(note && typeof note === 'object' && !Array.isArray(note), 'Hinweise müssen Sprachfelder sein.');
    for (const [locale, value] of Object.entries(note)) require(['de', 'en', 'el', 'ar'].includes(locale) && typeof value === 'string', 'Ein Hinweis enthält eine ungültige Sprache oder einen ungültigen Text.');
  }
  return data;
}
