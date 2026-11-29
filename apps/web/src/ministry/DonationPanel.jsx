import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Heart, Landmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { donations, site, ui } from './content';
import { useLocale } from './LocaleContext';
import { donorboxLinks, emptyDonations, formatIban, normalizeIban } from './donations-model.mjs';
import './donations.css';

const messages = {
  de: { bank: 'Per Überweisung spenden', holder: 'Empfänger', institution: 'Bank', reference: 'Verwendungszweck', copy: 'IBAN kopieren', copied: 'IBAN kopiert', copyError: 'Bitte die IBAN markieren und kopieren.', online: 'Online spenden', description: 'Wählen Sie Ihren Spendenbetrag und die gewünschte Häufigkeit im Formular.', load: 'Spendenformular öffnen', external: 'Bei Donorbox öffnen', privacy: 'Beim Öffnen wird eine Verbindung zu Donorbox hergestellt.', privacyLink: 'Datenschutz', close: 'Formular schließen', english: '', title: 'Spendenformular von Donorbox' },
  en: { bank: 'Donate by bank transfer', holder: 'Account holder', institution: 'Bank', reference: 'Payment reference', copy: 'Copy IBAN', copied: 'IBAN copied', copyError: 'Please select and copy the IBAN.', online: 'Donate online', description: 'Choose your donation amount and frequency in the form.', load: 'Open donation form', external: 'Open on Donorbox', privacy: 'Opening the form connects your browser to Donorbox.', privacyLink: 'Privacy', close: 'Close form', english: '', title: 'Donorbox donation form' },
  el: { bank: 'Δωρεά με τραπεζική μεταφορά', holder: 'Δικαιούχος', institution: 'Τράπεζα', reference: 'Αιτιολογία πληρωμής', copy: 'Αντιγραφή IBAN', copied: 'Το IBAN αντιγράφηκε', copyError: 'Επιλέξτε και αντιγράψτε το IBAN.', online: 'Ηλεκτρονική δωρεά', description: 'Επιλέξτε το ποσό και τη συχνότητα της δωρεάς σας στη φόρμα.', load: 'Άνοιγμα φόρμας δωρεάς', external: 'Άνοιγμα στο Donorbox', privacy: 'Με το άνοιγμα της φόρμας, το πρόγραμμα περιήγησής σας συνδέεται με το Donorbox.', privacyLink: 'Απόρρητο', close: 'Κλείσιμο φόρμας', english: 'Η εξωτερική φόρμα δωρεάς είναι στα αγγλικά.', title: 'Φόρμα δωρεάς Donorbox' },
  ar: { bank: 'التبرع عبر التحويل البنكي', holder: 'اسم المستفيد', institution: 'البنك', reference: 'مرجع التحويل', copy: 'نسخ رقم IBAN', copied: 'تم نسخ رقم IBAN', copyError: 'يرجى تحديد رقم IBAN ونسخه.', online: 'التبرع عبر الإنترنت', description: 'اختر مبلغ تبرعك وتكراره في النموذج.', load: 'فتح نموذج التبرع', external: 'فتح في Donorbox', privacy: 'عند فتح النموذج، يتصل متصفحك بخدمة Donorbox.', privacyLink: 'الخصوصية', close: 'إغلاق النموذج', english: 'نموذج التبرع الخارجي متاح باللغة الإنجليزية.', title: 'نموذج التبرع عبر Donorbox' },
};
function BankAccount({ bank, copy }) {
  const [result, setResult] = useState('');
  useEffect(() => { if (!result) return undefined; const timer = setTimeout(() => setResult(''), 4000); return () => clearTimeout(timer); }, [result]);
  async function copyAccount() {
    try { await navigator.clipboard.writeText(normalizeIban(bank.iban)); setResult('copied'); }
    catch { setResult('error'); }
  }
  return <article className="donation-bank">
    {bank.label && <h4>{bank.label}</h4>}
    <dl>
      <div><dt>{copy.holder}</dt><dd><bdi dir="ltr">{bank.accountHolder}</bdi></dd></div>
      <div><dt>{copy.institution}</dt><dd><bdi dir="ltr">{bank.bankName}</bdi></dd></div>
      <div><dt>IBAN</dt><dd className="donation-iban"><bdi dir="ltr">{formatIban(bank.iban)}</bdi></dd></div>
      {bank.bic && <div><dt>BIC / SWIFT</dt><dd><bdi dir="ltr">{bank.bic.replace(/\s/g, '').toUpperCase()}</bdi></dd></div>}
      {bank.reference && <div><dt>{copy.reference}</dt><dd><bdi dir="ltr">{bank.reference}</bdi></dd></div>}
    </dl>
    <button type="button" className="button button-secondary donation-copy" onClick={copyAccount}>
      {result === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{result === 'copied' ? copy.copied : copy.copy}
    </button>
    <span className="donation-copy-result" role="status">{result === 'error' ? copy.copyError : result === 'copied' ? copy.copied : ''}</span>
  </article>;
}
function DonorboxForm({ links, height, copy, privacyHref }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open || document.getElementById('philadelphia-donorbox-widget')) return;
    const script = document.createElement('script');
    script.id = 'philadelphia-donorbox-widget';
    script.src = 'https://donorbox.org/widget.js';
    script.setAttribute('paypalExpress', 'true');
    script.async = true;
    document.body.appendChild(script);
  }, [open]);
  return <article className="donation-online">
    <div className="donation-online-intro">
      <h3><Heart size={21} aria-hidden="true" />{copy.online}</h3>
      <p>{copy.description}</p>
      {copy.english && <p className="donation-language-note">{copy.english}</p>}
      <p className="donation-privacy">{copy.privacy} <Link to={privacyHref}>{copy.privacyLink}</Link></p>
      <div className="donation-actions"><button type="button" className={`button ${open ? 'button-secondary' : 'button-primary'}`} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? copy.close : copy.load}</button>
        <a className="text-link" href={links.campaign} target="_blank" rel="noopener noreferrer">{copy.external}<ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
    </div>
    {open && <iframe key={links.embed} className="donation-form" src={links.embed} title={copy.title} name="donorbox" allow="payment" allowpaymentrequest="" scrolling="no" frameBorder="0" height={height} referrerPolicy="strict-origin-when-cross-origin" onLoad={event => window.donorbox?.resizeDonationWidget?.(event.currentTarget)} />}
  </article>;
}
export default function DonationPanel({ config = donations }) {
  const { locale, t, href } = useLocale();
  const copy = messages[locale] || messages.en;
  const data = { ...emptyDonations, ...config };
  const links = donorboxLinks(data.donorboxCampaignUrl, locale);
  const banks = data.bankAccounts || [];
  const note = key => data[key]?.[locale] || data[key]?.de || '';
  if (!banks.length && !links && !site.donationUrl) return <p className="muted">{t(ui.donatePending)}</p>;
  return <div className="donation-panel">
    {note('recipientNote') && <p className="donation-recipient-note">{note('recipientNote')}</p>}
    <div className={`donation-options${links && banks.length ? ' has-online-and-bank' : ''}`}>
      {banks.length > 0 && <div className="donation-bank-list"><h3><Landmark size={21} aria-hidden="true" />{copy.bank}</h3>{banks.map((bank, index) => <BankAccount key={`${normalizeIban(bank.iban)}-${index}`} bank={bank} copy={copy} />)}</div>}
      {links ? <DonorboxForm key={links.embed} links={links} height={data.formHeight ?? 1000} copy={copy} privacyHref={href('privacy')} /> : site.donationUrl && <a className="button button-primary donation-legacy-link" href={site.donationUrl} target="_blank" rel="noopener noreferrer">{t(ui.donate)}<Heart size={16} aria-hidden="true" /></a>}
    </div>
    {note('receiptNote') && <p className="donation-receipt-note">{note('receiptNote')}</p>}
  </div>;
}
