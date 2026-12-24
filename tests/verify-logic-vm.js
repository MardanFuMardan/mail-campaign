// mail-campaign/tests/verify-logic-vm.js
/**
 * Ultra-Fast Zero-Dependency Node VM Logic Verifier
 * Validates campaign data structures, 6 phases of November 2026,
 * coupon isolation rules, SSR bootstrap hydration, and server generator-core parity.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { generateAllOutputs } = require('../api/_lib/generator-core');

function runVmLogicVerification() {
  const startTime = Date.now();
  console.log('===============================================================');
  console.log('⚡ NOON CAMPAIGN HUB — NODE VM LOGIC INTEGRITY VERIFIER');
  console.log('===============================================================\n');

  const htmlPath = path.resolve(__dirname, '../api/_private/hub.html');
  const dataPath = path.resolve(__dirname, '../api/_private/campaign-data.json');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  if (!scriptMatch) {
    throw new Error('No <script> tag found in ' + htmlPath);
  }

  const domState = {};
  function createMockElement(id) {
    return {
      id,
      value: '',
      innerHTML: '',
      textContent: '',
      style: {},
      classList: {
        add: () => {},
        remove: () => {},
        contains: () => false
      },
      children: [],
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: () => {}
    };
  }

  const mockDoc = {
    getElementById: (id) => domState[id] || (domState[id] = createMockElement(id)),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };

  const mockStorage = {
    _data: {},
    getItem: (k) => mockStorage._data[k] || null,
    setItem: (k, v) => { mockStorage._data[k] = String(v); },
    removeItem: (k) => { delete mockStorage._data[k]; },
    clear: () => { mockStorage._data = {}; }
  };

  const mockWin = {
    location: { pathname: '/', search: '' },
    addEventListener: () => {},
    localStorage: mockStorage,
    __NOON_BOOTSTRAP__: {
      static: rawData.static,
      campaigns: rawData.campaigns,
      isAdmin: false,
      openAdmin: false
    }
  };

  const context = vm.createContext({
    document: mockDoc,
    window: mockWin,
    localStorage: mockStorage,
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    console: {
      log: () => {},
      warn: () => {},
      error: () => {}
    },
    parseInt,
    parseFloat,
    Math,
    encodeURIComponent,
    decodeURIComponent,
    String,
    Array,
    Object,
    RegExp,
    Date,
    JSON,
    setTimeout: (fn) => setTimeout(fn, 0),
    clearTimeout: (t) => clearTimeout(t)
  });

  vm.runInContext(scriptMatch[1], context);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  console.log('▶️ Checking Campaign Seed Structures...');
  assert(typeof context.seedCampaigns === 'function', 'seedCampaigns function is defined in script');
  const seeds = context.seedCampaigns();
  assert(Array.isArray(seeds) && seeds.length >= 5, `seedCampaigns returns array with ${seeds.length} campaigns`);

  const nov = seeds.find(s => s.id === 'nov2026');
  assert(!!nov, 'nov2026 campaign exists in seeds');
  assert(nov && nov.phases && nov.phases.length === 6, `nov2026 contains exactly 6 phases (found: ${nov ? nov.phases.length : 0})`);

  console.log('\n▶️ Checking Coupon Isolation & Phase Rules for November 2026...');
  assert(nov.phases[0].promoCode === 'PROMO15', 'Phase 1 promoCode is PROMO15');
  assert(!nov.phases[0].secondaryCode, 'Phase 1 secondaryCode is null or empty');

  assert(nov.phases[1].promoCode === '1111SALE', 'Phase 2 promoCode is 1111SALE');
  assert(nov.phases[1].secondaryCode === 'B1G1', 'Phase 2 secondaryCode is B1G1');

  assert(nov.phases[2].promoCode === 'PROMO15', 'Phase 3 promoCode is PROMO15');
  assert(nov.phases[2].secondaryCode === 'YFS2026', 'Phase 3 secondaryCode is YFS2026 hype');

  assert(nov.phases[3].promoCode === 'PROMO15', 'Phase 4 promoCode is PROMO15');
  assert(nov.phases[3].secondaryCode === 'YFS2026', 'Phase 4 secondaryCode is YFS2026 hype');

  assert(nov.phases[4].promoCode === 'YFS2026', 'Phase 5 promoCode is YFS2026');
  assert(!nov.phases[4].secondaryCode, 'Phase 5 secondaryCode is null (PROMO15 strictly absent)');

  assert(nov.phases[5].promoCode === 'YFS2026', 'Phase 6 promoCode is YFS2026');
  assert(!nov.phases[5].secondaryCode, 'Phase 6 secondaryCode is null (PROMO15 strictly absent)');

  console.log('\n▶️ Checking GCC Country Discount Currencies and Limits...');
  const countries = ['QA', 'KW', 'BH', 'OM'];
  for (const country of countries) {
    const p1Dis = nov.phases[0].countryDiscounts[country];
    assert(!!p1Dis && !!p1Dis.en && !!p1Dis.ar, `Country ${country} has bilingual discounts in Phase 1`);
    assert(p1Dis.en.includes('15%'), `Country ${country} Phase 1 mentions 15% discount`);
  }

  console.log('\n▶️ Checking defaultCodeFor Helper Resolution...');
  for (let i = 0; i < 6; i++) {
    const codeQA = context.defaultCodeFor('QA', nov, i);
    const expected = (i === 1) ? '1111SALE' : (i >= 4) ? 'YFS2026' : 'PROMO15';
    assert(codeQA === expected, `defaultCodeFor Phase ${i + 1} resolves to ${expected} (got: ${codeQA})`);
  }

  console.log('\n▶️ Checking Content Generators & Server Parity...');
  const dummyInput = {
    name: 'Ahmed Test',
    country: 'QA',
    code: 'TESTCODE',
    phaseIx: 1,
    platform: 'Instagram Reels',
    subDay: '5',
    subMonth: '11',
    liveDay: '10',
    liveMonth: '11',
    fee: '500',
    kpi: '50K',
    sender: 'Mahmoud'
  };
  const phase1 = nov.phases[1];
  const disQA = phase1.countryDiscounts['QA'];

  const emailEn = context.buildEmail(nov, dummyInput, phase1, disQA, 'en');
  assert(typeof emailEn === 'string' && emailEn.length > 500, `buildEmail (EN) produces populated HTML (${emailEn.length} chars)`);
  assert(emailEn.includes('Ahmed Test'), 'buildEmail contains influencer name');
  assert(emailEn.includes('TESTCODE'), 'buildEmail contains custom code');

  const emailAr = context.buildEmail(nov, dummyInput, phase1, disQA, 'ar');
  assert(typeof emailAr === 'string' && emailAr.length > 500, `buildEmail (AR) produces populated HTML (${emailAr.length} chars)`);
  assert(emailAr.includes('Ahmed Test'), 'buildEmail (AR) contains influencer name');

  const briefEn = context.buildBrief(nov, dummyInput, phase1, disQA, 'en');
  assert(typeof briefEn === 'string' && briefEn.length > 500, `buildBrief (EN) produces populated HTML (${briefEn.length} chars)`);

  const briefAr = context.buildBrief(nov, dummyInput, phase1, disQA, 'ar');
  assert(typeof briefAr === 'string' && briefAr.length > 500, `buildBrief (AR) produces populated HTML (${briefAr.length} chars)`);

  const briefTxtAr = context.buildBriefTextHtml(nov, dummyInput, phase1, disQA, 'ar');
  assert(typeof briefTxtAr === 'string' && briefTxtAr.length > 300, `buildBriefTextHtml (AR) produces populated text (${briefTxtAr.length} chars)`);

  const serverOut = generateAllOutputs(rawData, {
    campaignId: 'nov2026',
    name: 'Ahmed Test',
    country: 'QA',
    code: 'TESTCODE',
    phaseIx: 1,
    platform: 'Instagram Reels',
    subDay: '5',
    subMonth: '11',
    liveDay: '10',
    liveMonth: '11',
    fee: '500',
    kpi: '50K',
    sender: 'Mahmoud'
  });
  assert(
    serverOut &&
    serverOut.emailEn === emailEn &&
    serverOut.emailAr === emailAr &&
    serverOut.briefEn === briefEn &&
    serverOut.briefAr === briefAr,
    'api/_lib/generator-core.js output matches client VM generators 100% byte-for-byte'
  );

  console.log('\n▶️ Checking Dubai Mall Online Launch Campaign (UAE Only & Optional Promo Code)...');
  const dm = seeds.find(s => s.id === 'dubaiMall2026');
  assert(!!dm, 'dubaiMall2026 campaign exists in seeds');
  assert(dm && dm.market === 'UAE', 'dubaiMall2026 market is UAE');
  assert(dm && Array.isArray(dm.countries) && dm.countries.length === 1 && dm.countries[0] === 'AE', 'dubaiMall2026 restricts countries strictly to [AE]');
  assert(dm && dm.optionalPromo === true && dm.brandProfile === 'dubai_mall', 'dubaiMall2026 uses optionalPromo=true and brandProfile=dubai_mall');
  assert(dm && Array.isArray(dm.phases) && dm.phases.length === 2, 'dubaiMall2026 contains 2 creative tracks (Physical & Digital)');
  assert(context.defaultCodeFor('AE', dm, 0) === '' && context.defaultCodeFor('AE', dm, 1) === '', 'defaultCodeFor returns empty string for optionalPromo campaign');

  const dmEmptyInput = {
    name: 'Salma Test',
    country: 'AE',
    code: '',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '12',
    subMonth: '05',
    liveDay: '18',
    liveMonth: '05',
    fee: '3500',
    kpi: '80K',
    sender: 'Mahmoud'
  };
  const dmP0 = dm.phases[0];
  const dmDis0 = (dmP0.countryDiscounts && dmP0.countryDiscounts.AE) || (dm.countryDiscounts && dm.countryDiscounts.AE) || {};
  const dmEmailEn0 = context.buildEmail(dm, dmEmptyInput, dmP0, dmDis0, 'en');
  const dmEmailAr0 = context.buildEmail(dm, dmEmptyInput, dmP0, dmDis0, 'ar');
  const dmBriefEn0 = context.buildBrief(dm, dmEmptyInput, dmP0, dmDis0, 'en');
  const dmBriefAr0 = context.buildBrief(dm, dmEmptyInput, dmP0, dmDis0, 'ar');
  const dmTxtEn0 = context.buildBriefText(dm, dmEmptyInput, dmP0, dmDis0, 'en');
  const dmTxtAr0 = context.buildBriefText(dm, dmEmptyInput, dmP0, dmDis0, 'ar');

  const dmServer0 = generateAllOutputs(rawData, {
    campaignId: 'dubaiMall2026',
    name: 'Salma Test',
    country: 'AE',
    code: '',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '12',
    subMonth: '05',
    liveDay: '18',
    liveMonth: '05',
    fee: '3500',
    kpi: '80K',
    sender: 'Mahmoud'
  });

  assert(
    dmServer0 &&
    dmServer0.emailEn === dmEmailEn0 &&
    dmServer0.emailAr === dmEmailAr0 &&
    dmServer0.briefEn === dmBriefEn0 &&
    dmServer0.briefAr === dmBriefAr0 &&
    dmServer0.briefTxtEn === dmTxtEn0 &&
    dmServer0.briefTxtAr === dmTxtAr0,
    'dubaiMall2026 Phase 1 (empty promo) matches server generator-core.js 100% byte-for-byte'
  );

  const emptyPromoAll = [dmEmailEn0, dmEmailAr0, dmBriefEn0, dmBriefAr0, dmTxtEn0, dmTxtAr0].join('\n');
  assert(
    !emptyPromoAll.includes('{CODE}') &&
    !emptyPromoAll.includes('PROMO15') &&
    !emptyPromoAll.includes('[ضع الكود هنا]') &&
    !emptyPromoAll.includes('[put the code here]') &&
    !emptyPromoAll.includes('الكرتونة') &&
    !dmEmailEn0.includes('Discount Code') &&
    !dmBriefEn0.includes('CAMPAIGN PROMO CODE'),
    'dubaiMall2026 with empty code omits all promo sections, placeholders, and noon box references'
  );
  assert(
    dmEmailEn0.includes('3500 AED') &&
    dmEmailEn0.includes('@thedubaimall') &&
    dmBriefEn0.includes('00:03') &&
    dmBriefEn0.includes('5 seconds') &&
    dmBriefEn0.includes('Come Spend the Day at Dubai Mall With Me') &&
    dmBriefEn0.includes('The 10,000 Step Fatigue') &&
    dmBriefAr0.includes('يُمنع ذكر أو منشن أو تسمية'),
    'dubaiMall2026 Phase 1 includes AED fee, @thedubaimall, 5s logo rule, tenant exclusion & Part 1 concepts'
  );

  // Part 2 + custom optional promo code
  const dmPromoInput = {
    name: 'Mariam Test',
    country: 'AE',
    code: 'DXB15',
    phaseIx: 1,
    platform: 'TikTok',
    subDay: '14',
    subMonth: '06',
    liveDay: '20',
    liveMonth: '06',
    fee: '4200',
    kpi: '',
    sender: 'Sara'
  };
  const dmP1 = dm.phases[1];
  const dmDis1 = (dmP1.countryDiscounts && dmP1.countryDiscounts.AE) || (dm.countryDiscounts && dm.countryDiscounts.AE) || {};
  const dmEmailEn1 = context.buildEmail(dm, dmPromoInput, dmP1, dmDis1, 'en');
  const dmEmailAr1 = context.buildEmail(dm, dmPromoInput, dmP1, dmDis1, 'ar');
  const dmBriefEn1 = context.buildBrief(dm, dmPromoInput, dmP1, dmDis1, 'en');
  const dmBriefAr1 = context.buildBrief(dm, dmPromoInput, dmP1, dmDis1, 'ar');
  const dmTxtEn1 = context.buildBriefText(dm, dmPromoInput, dmP1, dmDis1, 'en');
  const dmTxtAr1 = context.buildBriefText(dm, dmPromoInput, dmP1, dmDis1, 'ar');

  const dmServer1 = generateAllOutputs(rawData, {
    campaignId: 'dubaiMall2026',
    name: 'Mariam Test',
    country: 'AE',
    code: 'DXB15',
    phaseIx: 1,
    platform: 'TikTok',
    subDay: '14',
    subMonth: '06',
    liveDay: '20',
    liveMonth: '06',
    fee: '4200',
    kpi: '',
    sender: 'Sara'
  });

  assert(
    dmServer1 &&
    dmServer1.emailEn === dmEmailEn1 &&
    dmServer1.emailAr === dmEmailAr1 &&
    dmServer1.briefEn === dmBriefEn1 &&
    dmServer1.briefAr === dmBriefAr1 &&
    dmServer1.briefTxtEn === dmTxtEn1 &&
    dmServer1.briefTxtAr === dmTxtAr1,
    'dubaiMall2026 Phase 2 (custom code DXB15) matches server generator-core.js 100% byte-for-byte'
  );
  assert(
    dmEmailEn1.includes('DXB15') &&
    dmEmailAr1.includes('DXB15') &&
    dmBriefEn1.includes('DXB15') &&
    dmBriefAr1.includes('DXB15') &&
    dmTxtEn1.includes('DXB15') &&
    dmTxtAr1.includes('DXB15') &&
    dmBriefEn1.includes('ChatGPT') &&
    dmBriefEn1.includes('The Lazy Weekend Scroll'),
    'dubaiMall2026 Phase 2 renders custom promo code DXB15 across all 6 panes and includes Part 2 concepts + ChatGPT'
  );

  // Disallowed country QA coerced to AE
  const dmServerCoerced = generateAllOutputs(rawData, {
    campaignId: 'dubaiMall2026',
    name: 'Laila Test',
    country: 'QA',
    code: '',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '5',
    subMonth: '05',
    liveDay: '8',
    liveMonth: '05',
    fee: '2000',
    kpi: '',
    sender: ''
  });
  assert(
    dmServerCoerced &&
    dmServerCoerced.subjects['email-en'].includes('United Arab Emirates') &&
    !dmServerCoerced.emailEn.includes('Qatar') &&
    !dmServerCoerced.emailEn.includes('@noon_qar'),
    'dubaiMall2026 rejects/normalizes non-UAE country QA strictly to United Arab Emirates (AE)'
  );

  console.log('\n▶️ Checking Cutebee x noon & noon Supermall Campaign (UAE Only & Exclusivity)...');
  const cb = seeds.find(s => s.id === 'cutebee2026');
  assert(!!cb, 'cutebee2026 campaign exists in seeds');
  assert(cb && cb.market === 'UAE', 'cutebee2026 market is UAE');
  assert(cb && Array.isArray(cb.countries) && cb.countries.length === 1 && cb.countries[0] === 'AE', 'cutebee2026 restricts countries strictly to [AE]');
  assert(cb && cb.brandProfile === 'cutebee', 'cutebee2026 brandProfile is cutebee');
  assert(cb && Array.isArray(cb.phases) && cb.phases.length === 4, 'cutebee2026 contains 4 creative tracks');
  assert(cb && cb.promoCode === 'CUTEBEE30', 'cutebee2026 default promoCode is CUTEBEE30');

  const cbInput = {
    name: 'Noura Al-Ali',
    country: 'AE',
    code: 'CUTEBEE30',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '24',
    subMonth: '11',
    liveDay: '26',
    liveMonth: '11',
    fee: '4000',
    kpi: '250K',
    sender: 'Mahmoud'
  };
  const cbP0 = cb.phases[0];
  const cbDis0 = (cb.countryDiscounts && cb.countryDiscounts.AE) || {};
  const cbEmailEn0 = context.buildEmail(cb, cbInput, cbP0, cbDis0, 'en');
  const cbEmailAr0 = context.buildEmail(cb, cbInput, cbP0, cbDis0, 'ar');
  const cbBriefEn0 = context.buildBrief(cb, cbInput, cbP0, cbDis0, 'en');
  const cbBriefAr0 = context.buildBrief(cb, cbInput, cbP0, cbDis0, 'ar');
  const cbTxtEn0 = context.buildBriefText(cb, cbInput, cbP0, cbDis0, 'en');
  const cbTxtAr0 = context.buildBriefText(cb, cbInput, cbP0, cbDis0, 'ar');

  const cbServer0 = generateAllOutputs(rawData, {
    campaignId: 'cutebee2026',
    name: 'Noura Al-Ali',
    country: 'AE',
    code: 'CUTEBEE30',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '24',
    subMonth: '11',
    liveDay: '26',
    liveMonth: '11',
    fee: '4000',
    kpi: '250K',
    sender: 'Mahmoud'
  });

  assert(
    cbServer0 &&
    cbServer0.emailEn === cbEmailEn0 &&
    cbServer0.emailAr === cbEmailAr0 &&
    cbServer0.briefEn === cbBriefEn0 &&
    cbServer0.briefAr === cbBriefAr0 &&
    cbServer0.briefTxtEn === cbTxtEn0 &&
    cbServer0.briefTxtAr === cbTxtAr0,
    'cutebee2026 Phase 1 matches server generator-core.js 100% byte-for-byte'
  );

  assert(
    cbEmailEn0.includes('CUTEBEE30') &&
    cbEmailEn0.includes('30%') &&
    cbEmailEn0.includes('60-minute') &&
    cbBriefEn0.includes('00:03') &&
    cbBriefEn0.includes('5 seconds') &&
    cbBriefEn0.includes('@noon') &&
    cbBriefEn0.includes('@noon_uae') &&
    cbBriefAr0.includes('30%') &&
    cbBriefAr0.includes('خصم ثابت') &&
    cbBriefAr0.includes('60 دقيقة') &&
    cbTxtAr0.includes('قاعدة لوجو نون (5 ثوانٍ فقط)'),
    'cutebee2026 renders 30% discount, 60-min delivery, 5s logo rule, @noon handles and lowercase branding'
  );

  // Disallowed country QA coerced to AE
  const cbServerCoerced = generateAllOutputs(rawData, {
    campaignId: 'cutebee2026',
    name: 'Test QA',
    country: 'QA',
    code: '',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '24',
    subMonth: '11',
    liveDay: '26',
    liveMonth: '11',
    fee: '3000',
    kpi: '',
    sender: ''
  });
  assert(
    cbServerCoerced &&
    cbServerCoerced.subjects['email-en'].includes('United Arab Emirates') &&
    !cbServerCoerced.emailEn.includes('@noon_qar'),
    'cutebee2026 rejects/normalizes non-UAE country QA strictly to United Arab Emirates (AE)'
  );

  // =========================================================================
  // 8. Verify dec2026 (ROGCC December 2026 — PROMO15, Country Isolation, 4 Phases, Tags)
  // =========================================================================
  console.log('\n🔍 Testing dec2026 ROGCC December Campaign rules, PROMO15 tiers, country localization & client-server parity...');
  const decCamp = seeds.find(c => c.id === 'dec2026');
  assert(Boolean(decCamp), 'Campaign dec2026 exists in seed data');
  assert(seeds[0] && seeds[0].id === 'jan2027', 'jan2027 is first (default active) campaign in seed data');
  assert(
    decCamp &&
    decCamp.market === 'GCC' &&
    JSON.stringify(decCamp.countries) === '["QA","KW","BH","OM"]' &&
    decCamp.optionalPromo === false &&
    decCamp.promoCode === 'PROMO15' &&
    decCamp.brandProfile === 'noon_dec' &&
    Array.isArray(decCamp.phases) &&
    decCamp.phases.length === 4,
    'dec2026 is scoped to ROGCC [QA,KW,BH,OM] with optionalPromo=false, promoCode=PROMO15, brandProfile=noon_dec, and 4 phases'
  );

  // defaultCodeFor returns "PROMO15" across all 4 phases and 4 countries
  let decDefaultPromoAll = true;
  for (let pIx = 0; pIx < 4; pIx++) {
    for (const cCode of ['QA', 'KW', 'BH', 'OM']) {
      if (context.defaultCodeFor(cCode, decCamp, pIx) !== 'PROMO15') {
        decDefaultPromoAll = false;
      }
    }
  }
  assert(decDefaultPromoAll, 'dec2026 defaultCodeFor resolves to "PROMO15" across all 4 phases and 4 ROGCC territories');

  // All 16 phase x country combinations (default PROMO15) -> 100% client-server parity + country discount caps + zero leakage
  let decDefaultParityAll = true;
  let decDefaultCleanAll = true;
  const expectedTags = { QA: '@noon_Qar', KW: '@noon_kuwt', BH: '@noon_bahr', OM: '@noon_Omn' };
  const expectedCapsEn = { QA: '75 QAR', KW: '6 KWD', BH: '7.5 BHD', OM: '7.5 OMR' };
  const expectedCapsAr = { QA: '75 ريال قطري', KW: '6 دينار كويتي', BH: '7.5 دينار بحريني', OM: '7.5 ريال عماني' };
  const phaseCountryIsolationChecks = [
    { pIx: 0, cCode: 'QA', inc: ['#noon', '#noonYFS', '#noonChristmas', 'PROMO15', '75 QAR'], exc: ['#noon1212', "Bahrain Women's Day", 'يوم المرأة البحرينية', 'Bahrain National Day'] },
    { pIx: 0, cCode: 'KW', inc: ['#noon', '#noonYFS', '#noonChristmas', 'PROMO15', '6 KWD'], exc: ['#noon1212', "Bahrain Women's Day", 'يوم المرأة البحرينية', 'Qatar National Day'] },
    { pIx: 0, cCode: 'OM', inc: ['#noon', '#noonYFS', '#noonChristmas', 'PROMO15', '7.5 OMR'], exc: ['#noon1212', "Bahrain Women's Day", 'يوم المرأة البحرينية', 'Bahrain National Day'] },
    { pIx: 0, cCode: 'BH', inc: ['#noon', '#noonYFS', '#noonChristmas', 'PROMO15', '7.5 BHD', "Bahrain Women's Day", 'يوم المرأة البحرينية'], exc: ['#noon1212', 'Qatar National Day'] },
    { pIx: 1, cCode: 'KW', inc: ['#noon', '#noon1212', '#noonAnniversary', 'PROMO15', '6 KWD'], exc: ['#noonYFS', "Bahrain Women's Day", 'يوم المرأة البحرينية'] },
    { pIx: 2, cCode: 'BH', inc: ['#noon', '#BahrainNationalDay', '#noonBahrain', 'Bahrain National Day', 'اليوم الوطني البحريني', '7.5 BHD'], exc: ['#QatarNationalDay', 'Qatar National Day', 'اليوم الوطني القطري', '@noon.bahr'] },
    { pIx: 2, cCode: 'QA', inc: ['#noon', '#QatarNationalDay', '#noonQatar', 'Qatar National Day', 'اليوم الوطني القطري', '75 QAR'], exc: ['#BahrainNationalDay', 'Bahrain National Day', 'اليوم الوطني البحريني', "Bahrain Women's Day"] },
    { pIx: 2, cCode: 'KW', inc: ['#noon', '#noonGCC', 'PROMO15', '6 KWD'], exc: ['#BahrainNationalDay', '#QatarNationalDay', 'Bahrain National Day', 'Qatar National Day', 'اليوم الوطني البحريني', 'اليوم الوطني القطري'] },
    { pIx: 2, cCode: 'OM', inc: ['#noon', '#noonGCC', 'PROMO15', '7.5 OMR'], exc: ['#BahrainNationalDay', '#QatarNationalDay', 'Bahrain National Day', 'Qatar National Day', 'اليوم الوطني البحريني', 'اليوم الوطني القطري'] },
    { pIx: 3, cCode: 'OM', inc: ['#noon', '#noonEndOfYearSale', 'PROMO15', '7.5 OMR'], exc: ['#noon1212', 'Bahrain National Day', 'Qatar National Day'] }
  ];

  for (let pIx = 0; pIx < 4; pIx++) {
    for (const cCode of ['QA', 'KW', 'BH', 'OM']) {
      const decInput = {
        name: 'Amina ROGCC',
        country: cCode,
        code: 'PROMO15',
        phaseIx: pIx,
        platform: 'Instagram Reels',
        subDay: '10',
        subMonth: '12',
        liveDay: '15',
        liveMonth: '12',
        fee: '2500',
        kpi: '50%+',
        sender: 'Mahmoud'
      };
      const phaseObj = decCamp.phases[pIx];
      const disObj = (phaseObj && phaseObj.countryDiscounts && phaseObj.countryDiscounts[cCode]) ||
                     (decCamp.countryDiscounts && decCamp.countryDiscounts[cCode]) || {};
      const cEmailEn = context.buildEmail(decCamp, decInput, phaseObj, disObj, 'en', rawData.static);
      const cEmailAr = context.buildEmail(decCamp, decInput, phaseObj, disObj, 'ar', rawData.static);
      const cBriefEn = context.buildBrief(decCamp, decInput, phaseObj, disObj, 'en', rawData.static);
      const cBriefAr = context.buildBrief(decCamp, decInput, phaseObj, disObj, 'ar', rawData.static);
      const cTxtEn = context.buildBriefText(decCamp, decInput, phaseObj, disObj, 'en', rawData.static);
      const cTxtAr = context.buildBriefText(decCamp, decInput, phaseObj, disObj, 'ar', rawData.static);

      const sOut = generateAllOutputs(rawData, {
        campaignId: 'dec2026',
        name: decInput.name,
        country: cCode,
        code: '',
        phaseIx: pIx,
        platform: decInput.platform,
        subDay: decInput.subDay,
        subMonth: decInput.subMonth,
        liveDay: decInput.liveDay,
        liveMonth: decInput.liveMonth,
        fee: decInput.fee,
        kpi: decInput.kpi,
        sender: decInput.sender
      });

      if (!sOut ||
          sOut.emailEn !== cEmailEn || sOut.emailAr !== cEmailAr ||
          sOut.briefEn !== cBriefEn || sOut.briefAr !== cBriefAr ||
          sOut.briefTxtEn !== cTxtEn || sOut.briefTxtAr !== cTxtAr) {
        decDefaultParityAll = false;
      }

      const combined = [cEmailEn, cEmailAr, cBriefEn, cBriefAr, cTxtEn, cTxtAr].join('\n');
      const hasForbidden = (
        combined.includes('{CODE}') ||
        combined.includes('1111SALE') ||
        combined.includes('YFS2026') ||
        combined.includes('[ضع الكود هنا]') ||
        combined.includes('[put the code here]') ||
        combined.includes('1NPPoABim03gPoQCldtpanwKG--TRtTOV') ||
        combined.includes('()') ||
        combined.includes('[object') ||
        combined.includes('undefined') ||
        combined.includes('Net 30')
      );
      const hasMandatory = (
        combined.includes(expectedTags[cCode]) &&
        combined.includes('PROMO15') &&
        combined.includes(expectedCapsEn[cCode]) &&
        combined.includes(expectedCapsAr[cCode]) &&
        [cEmailEn, cEmailAr, cBriefEn, cBriefAr, cTxtEn, cTxtAr].every(x => x.includes('PROMO15')) &&
        cTxtEn.includes('Spark Code') &&
        cTxtAr.includes('Spark Code') &&
        cTxtEn.includes('REVIEW & APPROVAL PROCESS') &&
        cTxtAr.includes('عملية المراجعة والموافقة المسبقة') &&
        combined.includes('@noon') &&
        combined.includes('@noon_uae') &&
        combined.includes('?month=December') &&
        combined.includes('00:03 - 00:04') &&
        combined.includes('RAW') &&
        combined.includes('50%+') &&
        combined.includes('1 year') &&
        combined.includes('written approval') &&
        cEmailEn.includes('1BmwtEzWDN0R7iQZxrS6zMdHzpvDrKI1i') &&
        cEmailEn.includes('14H5-kbYklcqPAcJ3Flu4eq3r2fAme9Zm') &&
        cEmailAr.includes('1BmwtEzWDN0R7iQZxrS6zMdHzpvDrKI1i') &&
        cEmailAr.includes('14H5-kbYklcqPAcJ3Flu4eq3r2fAme9Zm') &&
        cBriefEn.includes('1BmwtEzWDN0R7iQZxrS6zMdHzpvDrKI1i') &&
        cBriefAr.includes('14H5-kbYklcqPAcJ3Flu4eq3r2fAme9Zm') &&
        cTxtEn.includes('1BmwtEzWDN0R7iQZxrS6zMdHzpvDrKI1i') &&
        cTxtAr.includes('14H5-kbYklcqPAcJ3Flu4eq3r2fAme9Zm')
      );
      if (hasForbidden || !hasMandatory) {
        decDefaultCleanAll = false;
      }
    }
  }
  assert(decDefaultParityAll, 'dec2026 all 16 phase x country outputs (PROMO15 default) match server generator-core.js 100% byte-for-byte');
  assert(decDefaultCleanAll, 'dec2026 renders PROMO15 + exact country caps (75 QAR / 6 KWD / 7.5 BHD / 7.5 OMR) across all 6 panes, aligned Plain Text (Spark Code/Approval), & zero Net 30/November links');

  // Verify per-country & per-phase isolation (no Bahrain Women's Day in QA/KW/OM, no BH/QA National Day cross-leak)
  let decTagsAndCountryIsolationValid = true;
  for (const ruleCheck of phaseCountryIsolationChecks) {
    const out = generateAllOutputs(rawData, {
      campaignId: 'dec2026',
      country: ruleCheck.cCode,
      phaseIx: ruleCheck.pIx,
      code: '',
      name: 'Huda'
    });
    const allOut = [out.emailEn, out.emailAr, out.briefEn, out.briefAr, out.briefTxtEn, out.briefTxtAr].join('\n');
    for (const req of ruleCheck.inc) {
      if (!allOut.includes(req)) {
        decTagsAndCountryIsolationValid = false;
      }
    }
    for (const ban of ruleCheck.exc) {
      if (allOut.includes(ban)) {
        decTagsAndCountryIsolationValid = false;
      }
    }
  }
  assert(decTagsAndCountryIsolationValid, 'dec2026 enforces strict country distribution (no Bahrain Women\'s Day in QA/KW/OM, strict BH vs QA vs KW/OM Phase 3 isolation + @noon_bahr)');

  const decSampleTxt = generateAllOutputs(rawData, { campaignId: 'dec2026', country: 'QA', phaseIx: 0, code: '' }).briefTxtEn;
  const heroCats = ['Beauty', 'Small Appliances', 'Home & Kitchen', 'Health & Nutrition', 'Baby Products', 'Cameras', 'Toys', 'Fashion'];
  assert(
    heroCats.every(cat => decSampleTxt.includes(cat)),
    'dec2026 brief lists all 8 featured December product categories'
  );

  // Manual promo code DEC15 propagation + client-server parity across all 6 panes
  const decCodeInput = {
    name: 'Noura Promo',
    country: 'KW',
    code: 'DEC15',
    phaseIx: 1,
    platform: 'TikTok',
    subDay: '8',
    subMonth: '12',
    liveDay: '11',
    liveMonth: '12',
    fee: '3000',
    kpi: '50%+',
    sender: 'Mahmoud'
  };
  const decPhase1 = decCamp.phases[1];
  const decDis1 = (decPhase1 && decPhase1.countryDiscounts && decPhase1.countryDiscounts[decCodeInput.country]) ||
                  (decCamp.countryDiscounts && decCamp.countryDiscounts[decCodeInput.country]) || {};
  const dcEmailEn = context.buildEmail(decCamp, decCodeInput, decPhase1, decDis1, 'en', rawData.static);
  const dcEmailAr = context.buildEmail(decCamp, decCodeInput, decPhase1, decDis1, 'ar', rawData.static);
  const dcBriefEn = context.buildBrief(decCamp, decCodeInput, decPhase1, decDis1, 'en', rawData.static);
  const dcBriefAr = context.buildBrief(decCamp, decCodeInput, decPhase1, decDis1, 'ar', rawData.static);
  const dcTxtEn = context.buildBriefText(decCamp, decCodeInput, decPhase1, decDis1, 'en', rawData.static);
  const dcTxtAr = context.buildBriefText(decCamp, decCodeInput, decPhase1, decDis1, 'ar', rawData.static);
  const dsOut = generateAllOutputs(rawData, { campaignId: 'dec2026', ...decCodeInput });

  assert(
    dsOut &&
    dsOut.emailEn === dcEmailEn && dsOut.emailAr === dcEmailAr &&
    dsOut.briefEn === dcBriefEn && dsOut.briefAr === dcBriefAr &&
    dsOut.briefTxtEn === dcTxtEn && dsOut.briefTxtAr === dcTxtAr &&
    [dcEmailEn, dcEmailAr, dcBriefEn, dcBriefAr, dcTxtEn, dcTxtAr].every(x => x.includes('DEC15') && !x.includes('{CODE}')),
    'dec2026 manual promo code DEC15 propagates across all 6 panes and matches server 100% byte-for-byte'
  );

  // Non-ROGCC country AE / SA coerced to QA
  const decCoerced = generateAllOutputs(rawData, {
    campaignId: 'dec2026',
    country: 'AE',
    phaseIx: 0,
    code: '',
    name: 'Test UAE'
  });
  assert(
    decCoerced &&
    decCoerced.subjects['email-en'].includes('Qatar') &&
    decCoerced.emailEn.includes('@noon_Qar'),
    'dec2026 coerces disallowed non-ROGCC country AE to QA (@noon_Qar)'
  );

  // Active & future campaigns payment (1-1.5 months max), duration (1st-end), 2-week window, and 1->2->3 escalation
  console.log('\n▶️ Checking Updated Payment (1–1.5 Months), Monthly Window (1st–End + 2w) & 1→2→3 KPI Escalation...');
  const futureGenericCamp = {
    ...decCamp,
    id: 'feb2027',
    nameEn: 'February 2027 Super Campaign',
    nameAr: 'حملة فبراير 2027 الكبرى',
    monthEn: 'February',
    brandProfile: undefined,
    optionalPromo: false,
    promoCode: 'FEB27'
  };
  const dataWithFuture = {
    ...rawData,
    campaigns: [...rawData.campaigns, futureGenericCamp]
  };
  const fPhase0 = futureGenericCamp.phases[0];
  const fDis0 = (fPhase0.countryDiscounts && fPhase0.countryDiscounts.QA) || (futureGenericCamp.countryDiscounts && futureGenericCamp.countryDiscounts.QA) || {};
  const fInput = {
    name: 'Salma Future',
    country: 'QA',
    code: 'FEB27',
    phaseIx: 0,
    platform: 'Instagram Reels',
    subDay: '5',
    subMonth: '02',
    liveDay: '8',
    liveMonth: '02',
    fee: '2500',
    kpi: '200K',
    sender: 'Mahmoud'
  };
  const fcEmailEn = context.buildEmail(futureGenericCamp, fInput, fPhase0, fDis0, 'en', rawData.static);
  const fcEmailAr = context.buildEmail(futureGenericCamp, fInput, fPhase0, fDis0, 'ar', rawData.static);
  const fcBriefEn = context.buildBrief(futureGenericCamp, fInput, fPhase0, fDis0, 'en', rawData.static);
  const fcBriefAr = context.buildBrief(futureGenericCamp, fInput, fPhase0, fDis0, 'ar', rawData.static);
  const fcTxtEn = context.buildBriefText(futureGenericCamp, fInput, fPhase0, fDis0, 'en', rawData.static);
  const fcTxtAr = context.buildBriefText(futureGenericCamp, fInput, fPhase0, fDis0, 'ar', rawData.static);
  const fsOut = generateAllOutputs(dataWithFuture, { campaignId: 'feb2027', ...fInput });

  assert(
    fsOut &&
    fsOut.emailEn === fcEmailEn && fsOut.emailAr === fcEmailAr &&
    fsOut.briefEn === fcBriefEn && fsOut.briefAr === fcBriefAr &&
    fsOut.briefTxtEn === fcTxtEn && fsOut.briefTxtAr === fcTxtAr,
    'Future generic campaign (feb2027) matches client-server 100% byte-for-byte across all 6 panes'
  );

  function verifyUpdatedTermsAllPanes(out, label) {
    const enPanes = [out.emailEn, out.briefEn, out.briefTxtEn];
    const arPanes = [out.emailAr, out.briefAr, out.briefTxtAr];
    let ok = true;
    for (const p of enPanes) {
      const low = p.toLowerCase();
      const winIx = low.indexOf('from the 1st to the end of the month');
      const bIx = winIx >= 0 ? low.indexOf('boost', winIx) : -1;
      const rIx = bIx >= 0 ? low.indexOf('repost', bIx) : -1;
      const fIx = rIx >= 0 ? low.indexOf('free video', rIx) : -1;
      if (!low.includes('1 to 1.5 months maximum') ||
          !low.includes('30–45 days') ||
          winIx < 0 ||
          !low.includes('2 weeks') ||
          !(winIx < bIx && bIx < rIx && rIx < fIx) ||
          p.includes('Net 30') ||
          low.includes('within 30 days')) {
        ok = false;
      }
    }
    for (const p of arPanes) {
      const winIx = p.indexOf('من يوم 1 في الشهر وحتى نهاية الشهر');
      const bIx = winIx >= 0 ? p.indexOf('ترويج', winIx) : -1;
      const rIx = bIx >= 0 ? p.indexOf('إعادة نشر', bIx) : -1;
      const fIx = rIx >= 0 ? p.indexOf('فيديو مجاني', rIx) : -1;
      if (!p.includes('شهر إلى شهر ونصف بحد أقصى') ||
          !p.includes('30 – 45 يوماً') ||
          winIx < 0 ||
          !p.includes('أسبوعين من نهاية الحملة') ||
          !(winIx < bIx && bIx < rIx && rIx < fIx) ||
          p.includes('Net 30') ||
          p.includes('خلال 30 يوماً')) {
        ok = false;
      }
    }
    assert(ok, `${label}: enforces 1–1.5 months payment, 1st–end window, 2-week deadline, strict 1→2→3 escalation, and zero Net 30 across all 6 panes`);
  }

  verifyUpdatedTermsAllPanes(generateAllOutputs(rawData, { campaignId: 'dec2026', country: 'QA', phaseIx: 0, code: '', kpi: '50%+', fee: '2000', name: 'Dec Test' }), 'dec2026');
  verifyUpdatedTermsAllPanes(generateAllOutputs(rawData, { campaignId: 'dubaiMall2026', country: 'AE', phaseIx: 0, code: '', kpi: '50%+', fee: '2000', name: 'DM Test' }), 'dubaiMall2026');
  verifyUpdatedTermsAllPanes(generateAllOutputs(rawData, { campaignId: 'cutebee2026', country: 'AE', phaseIx: 0, code: 'CUTEBEE30', kpi: '50%+', fee: '2000', name: 'CB Test' }), 'cutebee2026');
  verifyUpdatedTermsAllPanes(fsOut, 'feb2027 (future generic)');

  // =========================================================================
  // 9. Verify jan2027 (ROGCC January 2027 — PROMO15, Auto-Expiry, Zero Haq Al Laila, 24-combo parity)
  // =========================================================================
  console.log('\n🔍 Testing jan2027 ROGCC January Campaign, PROMO15, Auto-Expiry & 24 Phase×Country Parity...');
  const janCamp = seeds.find(c => c.id === 'jan2027');
  assert(
    janCamp &&
    janCamp.market === 'GCC' &&
    JSON.stringify(janCamp.countries) === '["QA","KW","BH","OM"]' &&
    janCamp.brandProfile === 'noon_jan2027' &&
    janCamp.optionalPromo === false &&
    janCamp.promoCode === 'PROMO15' &&
    janCamp.expiresOn === '2027-01-31' &&
    Array.isArray(janCamp.phases) &&
    janCamp.phases.length === 6,
    'jan2027 is scoped to ROGCC [QA,KW,BH,OM] with promoCode=PROMO15, expiresOn=2027-01-31, brandProfile=noon_jan2027, and 6 phases'
  );

  // Auto-expiry date boundary tests (GCC UTC+3)
  assert(context.isCampaignExpired(janCamp, new Date('2026-12-24T12:00:00Z')) === false, 'jan2027 is ACTIVE on 2026-12-24');
  assert(context.isCampaignExpired(janCamp, new Date('2027-01-30T20:59:00Z')) === false, 'jan2027 is still ACTIVE at 2027-01-30 23:59 GCC');
  assert(context.isCampaignExpired(janCamp, new Date('2027-01-30T21:01:00Z')) === true, 'jan2027 auto-expires at 2027-01-31 00:01 GCC');
  assert(context.isCampaignExpired(janCamp, new Date('2027-02-01T10:00:00Z')) === true, 'jan2027 remains EXPIRED on 2027-02-01');
  assert(context.pickDefaultCampaign(seeds, new Date('2026-12-24T12:00:00Z')).id === 'jan2027', 'pickDefaultCampaign selects jan2027 while active');
  assert(context.pickDefaultCampaign(seeds, new Date('2027-01-31T10:00:00Z')).id !== 'jan2027', 'pickDefaultCampaign skips jan2027 starting 2027-01-31');

  let janParityAll = true;
  let janCleanAll = true;
  for (let pIx = 0; pIx < 6; pIx++) {
    for (const cCode of ['QA', 'KW', 'BH', 'OM']) {
      const janIn = {
        name: 'Tariq ROGCC',
        country: cCode,
        code: 'PROMO15',
        phaseIx: pIx,
        platform: 'Instagram Reels',
        subDay: '12',
        subMonth: '01',
        liveDay: '16',
        liveMonth: '01',
        fee: '2800',
        kpi: '50%+',
        sender: 'Mahmoud'
      };
      const ph = janCamp.phases[pIx];
      const dObj = (ph.countryDiscounts && ph.countryDiscounts[cCode]) || janCamp.countryDiscounts[cCode] || {};
      const eEn = context.buildEmail(janCamp, janIn, ph, dObj, 'en', rawData.static);
      const eAr = context.buildEmail(janCamp, janIn, ph, dObj, 'ar', rawData.static);
      const bEn = context.buildBrief(janCamp, janIn, ph, dObj, 'en', rawData.static);
      const bAr = context.buildBrief(janCamp, janIn, ph, dObj, 'ar', rawData.static);
      const tEn = context.buildBriefText(janCamp, janIn, ph, dObj, 'en', rawData.static);
      const tAr = context.buildBriefText(janCamp, janIn, ph, dObj, 'ar', rawData.static);
      const srvJan = generateAllOutputs(rawData, { campaignId: 'jan2027', ...janIn, code: '' });
      if (!srvJan || srvJan.emailEn !== eEn || srvJan.emailAr !== eAr || srvJan.briefEn !== bEn || srvJan.briefAr !== bAr || srvJan.briefTxtEn !== tEn || srvJan.briefTxtAr !== tAr) {
        janParityAll = false;
      }
      const allJan = [eEn, eAr, bEn, bAr, tEn, tAr].join('\n');
      const hasBan = (
        /Haq Al Laila|حق الليلة|Sha'ban|شعبان|Net 30|December|ديسمبر|\{CODE\}|1NPPoABim03gPoQCldtpanwKG--TRtTOV|14H5-kbYklcqPAcJ3Flu4eq3r2fAme9Zm|undefined|\[object/i.test(allJan)
      );
      const hasReq = (
        allJan.includes(expectedTags[cCode]) &&
        allJan.includes('PROMO15') &&
        allJan.includes(expectedCapsEn[cCode]) &&
        allJan.includes('1uDuBzP_am3QjJN-gzPkbv3ksoe-wqKWH') &&
        allJan.includes('17AlOSQJHdgnLQQU0rQKJoKVqbEvLgYsE') &&
        allJan.includes('?month=January') &&
        allJan.includes('00:03') &&
        allJan.includes('RAW') &&
        allJan.includes('1 to 1.5 months maximum') &&
        allJan.includes('شهر إلى شهر ونصف بحد أقصى') &&
        allJan.includes('2 weeks') &&
        allJan.includes('free video') &&
        allJan.includes('فيديو مجاني')
      );
      if (hasBan || !hasReq) janCleanAll = false;
    }
  }
  assert(janParityAll, 'jan2027 all 24 phase x country combinations (144 panes) match server generator-core.js 100% byte-for-byte');
  assert(janCleanAll, 'jan2027 enforces PROMO15 + caps, Drive PDF links, ?month=January, updated terms, & ZERO Haq Al Laila/Net 30/December');

  // Clean Email vs Brief role separation + agency-grade polish (zero *, ROGCC, 🧾, . —, private fee in Brief)
  const janSample = generateAllOutputs(rawData, { campaignId: 'jan2027', country: 'BH', phaseIx: 3, code: '', name: 'Sara BH', fee: '2500', kpi: '50%+', platform: 'Instagram Reels', subDay: '10', subMonth: '01', liveDay: '16', liveMonth: '01', sender: 'Mahmoud' });
  const emailAndBriefHtml = [janSample.emailEn, janSample.emailAr, janSample.briefEn, janSample.briefAr].join('\n');
  const allJanSample = [janSample.emailEn, janSample.emailAr, janSample.briefEn, janSample.briefAr, janSample.briefTxtEn, janSample.briefTxtAr].join('\n');
  const bEnAssignedIx = janSample.briefEn.indexOf('Assigned Phase & Creative Direction');
  const bEnCatsIx = janSample.briefEn.indexOf('Campaign Overview & 8 Featured Categories');
  const bArAssignedIx = janSample.briefAr.indexOf('المرحلة المخصصة والتوجيه الإبداعي');
  const bArCatsIx = janSample.briefAr.indexOf('نظرة عامة والفئات الثمان في الحملة');
  assert(
    !emailAndBriefHtml.includes('Official Influencer Campaign Brief —') &&
    !emailAndBriefHtml.includes('Official Collaboration Terms —') &&
    !janSample.emailEn.includes('#FEEE00; padding:16px') &&
    !janSample.briefEn.includes('#FEEE00; padding:16px') &&
    !janSample.emailAr.includes('تأكيد تعاون رسمي —') &&
    !allJanSample.includes('ROGCC') &&
    !allJanSample.includes('[Primary Hero Event]') &&
    !allJanSample.includes('Sale*') &&
    !allJanSample.includes('Festival*') &&
    !allJanSample.includes('🧾') &&
    !emailAndBriefHtml.includes('. — ') &&
    // Fee stays strictly inside commercial Email (never leaked in Brief HTML or Plain Text)
    janSample.emailEn.includes('2500 AED') &&
    janSample.emailAr.includes('2500 AED') &&
    !janSample.briefEn.includes('2500 AED') &&
    !janSample.briefAr.includes('2500 AED') &&
    !janSample.briefTxtEn.includes('2500 AED') &&
    !janSample.briefTxtAr.includes('2500 AED') &&
    // Hero pill badge & semantic hanging-indent KPIs
    janSample.emailEn.includes('Hero Campaign') &&
    janSample.emailAr.includes('الحملة الرئيسية') &&
    janSample.briefEn.includes('Hero Campaign') &&
    janSample.emailEn.includes('<ol style=') &&
    janSample.briefEn.includes('<ol style=') &&
    // Subtle 4px noon yellow accent beside Brief title
    janSample.briefEn.includes('border-left:4px solid #FEEE00') &&
    janSample.briefAr.includes('border-right:4px solid #FEEE00') &&
    // Priority order in Brief: 01 Assigned Phase comes BEFORE 02 8 Featured Categories
    bEnAssignedIx > 0 && bEnCatsIx > bEnAssignedIx &&
    bArAssignedIx > 0 && bArCatsIx > bArAssignedIx &&
    // Email focuses cleanly on commercial/contracting terms, links, dates & KPIs (NO duplicate DO/DON'T grid, 8-category table, or font section)
    janSample.emailEn.includes('Assigned Campaign Phase') &&
    janSample.emailEn.includes('Active Promo Code') &&
    janSample.emailEn.includes('Agreement, Deliverables &amp; Timeline Summary') &&
    janSample.emailEn.includes('Explicit written approval') &&
    janSample.emailEn.includes('Official Links &amp; Campaign Briefs (PDF)') &&
    janSample.emailEn.includes('Payment Terms &amp; Invoice Submission') &&
    janSample.emailEn.includes('Performance KPIs &amp; Content Rights') &&
    janSample.emailEn.includes('Next Steps') &&
    !janSample.emailEn.includes('Mandatory Best Practices (DO)') &&
    !janSample.emailEn.includes('Camping &amp; Outdoor') &&
    !janSample.emailEn.includes('Recommended Bilingual Fonts') &&
    janSample.emailAr.includes('ملخص التعاقد والمخرجات والجدول الزمني') &&
    janSample.emailAr.includes('الروابط الرسمية وملفات البريف (PDF)') &&
    janSample.emailAr.includes('الشروط المالية وإصدار الفاتورة') &&
    janSample.emailAr.includes('مؤشرات الأداء (KPIs) وحقوق الاستخدام') &&
    janSample.emailAr.includes('بورتال فواتير نون (شهر يناير)') &&
    janSample.emailAr.includes('الخطوات التالية') &&
    !janSample.emailAr.includes('افعل — ممارسات مطلوبة') &&
    !janSample.emailAr.includes('الخطوط الموصى بها') &&
    // Brief owns the full 7-section creative direction, 8 categories, typography, Do's/Don'ts & Spark Code
    janSample.briefEn.includes('Recommended Bilingual Fonts') &&
    janSample.briefEn.includes('Approval Checklist: Do\'s & Don\'ts') &&
    janSample.briefEn.includes('DO — Mandatory Best Practices') &&
    janSample.briefEn.includes('TikTok Spark Code') &&
    janSample.briefAr.includes('قائمة الاعتماد: افعل ولا تفعل') &&
    janSample.briefAr.includes('TikTok Spark Code') &&
    !janSample.briefEn.includes('08'),
    'jan2027 passes all 6 agency-grade polish checks (no */ROGCC/🧾/.—, fee private to Email, Brief 01=Phase, semantic KPIs)'
  );

  // Strict Back to School market isolation (while allowing the 4-column ROGCC PROMO15 cap reference table)
  const btsQA = generateAllOutputs(rawData, { campaignId: 'jan2027', country: 'QA', phaseIx: 0, code: '', name: 'Test QA' });
  const btsBH = generateAllOutputs(rawData, { campaignId: 'jan2027', country: 'BH', phaseIx: 0, code: '', name: 'Test BH' });
  assert(
    btsQA.briefEn.includes('January 1 – 14') &&
    btsQA.briefEn.includes('Back to School Refresh (Qatar)') &&
    !btsQA.briefEn.includes('January 28 – 31') &&
    !btsQA.briefEn.includes('Back to School Refresh (Bahrain)') &&
    !btsQA.briefEn.includes('BH &amp; OM') &&
    !btsQA.briefEn.includes('@noon_bahr') &&
    !btsQA.briefTxtEn.includes('January 28 – 31') &&
    btsBH.briefEn.includes('January 28 – 31') &&
    btsBH.briefEn.includes('Back to School Refresh (Bahrain)') &&
    !btsBH.briefEn.includes('January 1 – 14') &&
    !btsBH.briefEn.includes('Back to School Refresh (Kuwait)') &&
    !btsBH.briefEn.includes('KW &amp; QA') &&
    !btsBH.briefEn.includes('@noon_kuwt') &&
    !btsBH.briefTxtEn.includes('January 1 – 14'),
    'jan2027 Back to School strictly isolates QA/KW (Jan 1–14) from BH/OM (Jan 28–31)'
  );

  // Manual code override JAN27 on jan2027
  const janOv = generateAllOutputs(rawData, { campaignId: 'jan2027', country: 'OM', phaseIx: 3, code: 'JAN27', name: 'Nadia OM' });
  assert(
    [janOv.emailEn, janOv.emailAr, janOv.briefEn, janOv.briefAr, janOv.briefTxtEn, janOv.briefTxtAr].every(x => x.includes('JAN27') && x.includes('#BigCampingSale')),
    'jan2027 custom promo override JAN27 propagates across all 6 panes on Big Camping Sale'
  );
  verifyUpdatedTermsAllPanes(janOv, 'jan2027');

  // Legacy archived campaign (nov2026) remains unchanged
  const novKeep = generateAllOutputs(rawData, { campaignId: 'nov2026', country: 'QA', phaseIx: 0, code: 'QAT2', kpi: '50%+', fee: '2000', name: 'Nov Keep' });
  assert(
    novKeep &&
    novKeep.emailEn.includes('within 30 days') &&
    novKeep.briefTxtEn.includes('within 30 days') &&
    novKeep.briefTxtAr.includes('30 يوماً') &&
    !novKeep.emailEn.includes('free video') &&
    !novKeep.briefEn.includes('1 to 1.5 months maximum'),
    'Archived campaign nov2026 retains legacy 30-day payment & golden baseline KPI untouched'
  );

  const elapsed = Date.now() - startTime;
  console.log('\n===============================================================');
  console.log(`📊 NODE VM RESULTS: ${passed} PASSED, ${failed} FAILED in ${elapsed}ms`);
  console.log('===============================================================');

  if (failed > 0) {
    throw new Error(`${failed} VM logic assertions failed!`);
  }

  return { passed, failed, elapsed };
}

if (require.main === module) {
  try {
    runVmLogicVerification();
    process.exit(0);
  } catch (err) {
    console.error('Fatal error in VM Logic Verifier:', err);
    process.exit(1);
  }
}

module.exports = { runVmLogicVerification };
