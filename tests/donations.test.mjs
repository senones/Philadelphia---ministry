import { test } from 'node:test';
import assert from 'node:assert/strict';
import { donorboxLinks, emptyDonations, formatIban, normalizeIban, validIban, validateDonations } from '../apps/web/src/ministry/donations-model.mjs';

const account = { accountHolder: 'Test fixture', bankName: 'Test bank', iban: 'DE89 3704 0044 0532 0130 00', bic: 'COBADEFFXXX', reference: '' };
const config = () => ({ ...structuredClone(emptyDonations), bankAccounts: [structuredClone(account)] });
test('only a Donorbox campaign can become an embedded payment destination', () => {
  for (const input of ['http://donorbox.org/example', 'https://donorbox.org.evil.example/example', 'https://evil.example/donorbox.org/example', 'https://user:secret@donorbox.org/example', 'https://donorbox.org:8443/example', 'javascript:alert(1)', '<iframe src="https://donorbox.org/example">', 'https://donorbox.org/embed/', 'https://donorbox.org/privacy', 'https://donorbox.org/embed/../login', 'https://donorbox.org/a%2fb']) assert.equal(donorboxLinks(input), null, input);
});
test('both campaign and copied embed links resolve to the same safe destination', () => {
  assert.deepEqual(donorboxLinks('https://donorbox.org/example-campaign?amount=50&utm_source=test', 'de'), donorboxLinks('https://www.donorbox.org/embed/example-campaign', 'de'));
  assert.equal(donorboxLinks('https://donorbox.org/example-campaign','de').embed, 'https://donorbox.org/embed/example-campaign?language=de');
  assert.equal(donorboxLinks('https://donorbox.org/philadelphia?amount=50','de').campaignId, 'philadelphia');
});
test('Greek and Arabic fallback links request the supported English language', () => {
  for (const locale of ['el','ar','en']) assert.equal(donorboxLinks('https://donorbox.org/example-campaign',locale).language,'en');
});
test('an empty campaign does not create a payment URL', () => {
  for (const input of ['', ' ', null, undefined, 15]) assert.equal(donorboxLinks(input), null);
});
test('IBANs are checked and copied in normalized form', () => {
  assert(validIban(account.iban)); assert.equal(normalizeIban(' de89 3704 0044 0532 0130 00 '),'DE89370400440532013000');
  assert.equal(formatIban(normalizeIban(account.iban)),account.iban);
  for(const input of ['DE89370400440532013001','DE893704004405320130','DE89 3704 0044 0532 0130 00<','not an account',null])assert.equal(validIban(input),false);
});
test('bank-only and empty configurations work without any payment-provider account', () => {
  assert.equal(validateDonations(config()).donorboxCampaignUrl,'');
  assert.equal(validateDonations(structuredClone(emptyDonations)).bankAccounts.length,0);
});
test('bank names, beneficiaries, IBANs and BICs cannot be silently malformed', () => {
  for(const changes of [{accountHolder:''},{bankName:''},{iban:'DE00'},{bic:'invalid'},{reference:123}])assert.throws(()=>validateDonations({...config(),bankAccounts:[{...account,...changes}]}),/Spenden:/);
});
test('payment settings reject arbitrary destinations, malformed lists and heights', () => {
  for(const changes of [{donorboxCampaignUrl:'https://example.org/pay'},{bankAccounts:{}},{formHeight:400},{formHeight:2000},{formHeight:'1000'},{recipientNote:'a string'},{receiptNote:{fr:'unsupported'}}])assert.throws(()=>validateDonations({...config(),...changes}),/Spenden:/);
});
test('empty optional CMS fields and all four note languages remain accepted', () => {
  const data=config();data.bankAccounts[0].label=null;data.bankAccounts[0].bic='';data.bankAccounts[0].reference='';
  data.recipientNote={de:'Empfänger',en:'Recipient',el:'Δικαιούχος',ar:'المستفيد'};
  assert.equal(validateDonations(data),data);
});
