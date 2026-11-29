import assert from 'node:assert/strict';
import test from 'node:test';
import {
  brandList, chromeVersion, clientHintBrands, greasedBrand, desktopUserAgent, identityForUrl, identityHeaders, identityOverride, isSigninRequest, isGoogleSigninUrl, mobileUserAgent, signinUserAgent, userAgentMetadata, versionlessUserAgent, withoutChromeBrand,
} from './native-browser-user-agent.js';

const ELECTRON_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Timon/0.1.9 Chrome/156.0.8078.100 Electron/45.3.2 Safari/537.36';

test('the desktop user agent names neither Electron nor the app', () => {
  const ua = desktopUserAgent(ELECTRON_UA);
  assert.equal(ua, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.100 Safari/537.36');
  assert.equal(desktopUserAgent(ua), ua);
});

test('a user agent without an app token is left alone', () => {
  const plain = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36';
  assert.equal(desktopUserAgent(plain), plain);
});

test('chrome version falls back when the string carries none', () => {
  assert.equal(chromeVersion(ELECTRON_UA), '156.0.8078.100');
  assert.equal(chromeVersion('curl/8'), '156.0.0.0');
  assert.match(mobileUserAgent('156.0.8078.100'), /Chrome\/156\.0\.8078\.100 Mobile Safari/);
});

test('client hints carry no Electron brand and follow the host platform', () => {
  const mac = userAgentMetadata('156.0.8078.100', false, 'darwin', '14.5.0');
  assert.equal(mac.platform, 'macOS');
  assert.equal(mac.platformVersion, '14.5.0');
  assert.ok(mac.brands.every((entry) => !/electron/i.test(entry.brand)));
  assert.equal(mac.brands.find((entry) => entry.brand === 'Chromium')?.version, '156');
  assert.equal(userAgentMetadata('156.0.0.0', false, 'win32', '10.0.19045').platform, 'Windows');
  assert.equal(userAgentMetadata('156.0.0.0', false, 'linux', '6.14.0').platform, 'Linux');
  const phone = userAgentMetadata('156.0.0.0', true, 'darwin', '14.5.0');
  assert.deepEqual([phone.mobile, phone.platform], [true, 'Android']);
});

test('only https pages of Google\'s sign-in host get the sign-in identity', () => {
  assert.equal(identityForUrl('https://accounts.google.com/v3/signin/identifier?continue=x'), 'googleSignin');
  assert.equal(identityForUrl('https://accounts.google.com/o/oauth2/v2/auth?client_id=1'), 'googleSignin');
  assert.equal(identityForUrl('https://accounts.google.com.evil.example/'), 'chrome');
  assert.equal(identityForUrl('http://accounts.google.com/'), 'chrome');
  assert.equal(identityForUrl('https://www.google.com/'), 'chrome');
  assert.equal(identityForUrl('https://app.example.com/?next=https://accounts.google.com/'), 'chrome');
  assert.equal(identityForUrl('about:blank'), 'chrome');
  assert.equal(isGoogleSigninUrl('not a url'), false);
});

test('on Google\'s sign-in host the UA loses its Chrome version and no brand is announced', () => {
  const ua = desktopUserAgent(ELECTRON_UA);
  assert.equal(versionlessUserAgent(ua), 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari/537.36');
  assert.equal(versionlessUserAgent(mobileUserAgent('156.0.8078.100')), 'Mozilla/5.0 (Linux; Android 14; Timon) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Mobile Safari/537.36');
  const metadata = userAgentMetadata('156.0.8078.100', false, 'darwin', '14.5.0');
  const signin = identityOverride('googleSignin', ua, metadata);
  assert.equal(signin.userAgent, versionlessUserAgent(ua));
  assert.deepEqual(signin.userAgentMetadata.brands.map((entry) => entry.brand), ['Not:A-Brand', 'Chromium']);
  assert.deepEqual(signin.userAgentMetadata.fullVersionList.map((entry) => entry.brand), ['Not:A-Brand', 'Chromium']);
  assert.equal(signin.userAgentMetadata.platform, 'macOS');
  // Everywhere else the identity stays what it was, Chrome brand included.
  assert.deepEqual(identityOverride('chrome', ua, metadata), { userAgent: ua, userAgentMetadata: metadata });
  assert.ok(metadata.brands.some((entry) => entry.brand === 'Google Chrome'));
});

test('a request header loses Electron\'s tokens, and its Chrome version only on the sign-in host', () => {
  const clean = desktopUserAgent(ELECTRON_UA);
  assert.equal(signinUserAgent(ELECTRON_UA, false), clean);
  assert.equal(signinUserAgent(ELECTRON_UA, true), versionlessUserAgent(clean));
  assert.equal(signinUserAgent(versionlessUserAgent(clean), true), versionlessUserAgent(clean));
});

test('a request carries one coherent identity: versionless UA with Chromium brands, or the full Chrome one', () => {
  const metadata = userAgentMetadata('156.0.8078.100', false, 'linux', '6.14.0');
  const google = 'https://accounts.google.com/v3/signin/identifier?continue=x';
  // A tab sent to Google by its site: the navigation leaves before did-navigate switches the tab.
  assert.equal(isSigninRequest({ url: google, resourceType: 'mainFrame', onSigninPage: false }), true);
  // A site's "Sign in with Google" button frame keeps the site's identity, like its navigator.
  assert.equal(isSigninRequest({ url: google, resourceType: 'subFrame', onSigninPage: false }), false);
  // A popup opened onto Google, or a document already there: all of its requests.
  assert.equal(isSigninRequest({ url: 'https://www.gstatic.com/x.js', resourceType: 'script', onSigninPage: true }), true);
  assert.equal(isSigninRequest({ url: 'https://app.example.com/', resourceType: 'mainFrame', onSigninPage: false }), false);
  const sent = { 'User-Agent': ELECTRON_UA, 'sec-ch-ua': '"Chromium";v="156", "Google Chrome";v="156"', 'sec-ch-ua-full-version-list': 'x', Accept: '*/*' };
  const signin = identityHeaders(sent, true, metadata);
  assert.equal(signin['User-Agent'], versionlessUserAgent(desktopUserAgent(ELECTRON_UA)));
  assert.equal(signin['sec-ch-ua'], '"Not:A-Brand";v="8", "Chromium";v="156"');
  assert.doesNotMatch(signin['sec-ch-ua-full-version-list']!, /Google Chrome/);
  assert.equal(signin.Accept, '*/*');
  const site = identityHeaders(sent, false, metadata);
  assert.equal(site['User-Agent'], desktopUserAgent(ELECTRON_UA));
  assert.match(site['sec-ch-ua']!, /"Google Chrome";v="156"/);
  assert.equal(identityHeaders({ Accept: '*/*' }, true, metadata).Accept, '*/*', 'no hint header is added where none was sent');
});

// The `Sec-CH-UA` each Chrome release really sends: the grease entry and the order both follow the major.
const CHROME_SEC_CH_UA: Array<[string, string]> = [
  ['116.0.5845.96', '"Chromium";v="116", "Not)A;Brand";v="24", "Google Chrome";v="116"'],
  ['120.0.6099.109', '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"'],
  ['124.0.6367.60', '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"'],
  ['130.0.6723.58', '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"'],
  ['131.0.6778.85', '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"'],
  ['156.0.8078.100', '"Not:A-Brand";v="8", "Chromium";v="156", "Google Chrome";v="156"'],
];

for (const [chrome, header] of CHROME_SEC_CH_UA) {
  test(`Chrome ${chrome.split('.')[0]} announces the brand list Chrome itself sends`, () => {
    const metadata = userAgentMetadata(chrome, false, 'linux', '6.14.0');
    assert.equal(clientHintBrands(metadata.brands), header);
    const grease = greasedBrand(Number.parseInt(chrome, 10));
    const full = metadata.fullVersionList;
    assert.deepEqual(full.map((entry) => entry.brand), metadata.brands.map((entry) => entry.brand), 'same order in both lists');
    assert.deepEqual(full.find((entry) => entry.brand === grease.brand), { brand: grease.brand, version: `${grease.version}.0.0.0` });
    assert.equal(full.find((entry) => entry.brand === 'Google Chrome')?.version, chrome);
  });
}

test('Chrome 156 greases with Not:A-Brand v8, not the Not_A Brand v24 of older releases', () => {
  assert.deepEqual(greasedBrand(156), { brand: 'Not:A-Brand', version: '8' });
  assert.deepEqual(greasedBrand(131), { brand: 'Not_A Brand', version: '24' });
});

test('an unbranded build lists grease and Chromium alone, in the order its major picks', () => {
  assert.equal(clientHintBrands(brandList('156.0.8078.100', null, false)), '"Not:A-Brand";v="8", "Chromium";v="156"');
  assert.equal(clientHintBrands(brandList('131.0.6778.85', null, false)), '"Chromium";v="131", "Not_A Brand";v="24"');
  const signin = withoutChromeBrand(userAgentMetadata('131.0.6778.85', false, 'linux', '6.14.0'));
  assert.equal(clientHintBrands(signin.fullVersionList), '"Chromium";v="131.0.6778.85", "Not_A Brand";v="24.0.0.0"');
});

test('a version that is not a number falls back on the bundled Chromium', () => {
  assert.equal(clientHintBrands(brandList('', 'Google Chrome', false)), '"Not:A-Brand";v="8", "Chromium";v="156", "Google Chrome";v="156"');
});
