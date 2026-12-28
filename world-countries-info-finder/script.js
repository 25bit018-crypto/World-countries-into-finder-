/* ==========================================================================
   World Countries Info Finder — Application Logic
   Uses REST Countries v3.1 API with graceful offline fallback dataset.
   ========================================================================== */

(() => {
  'use strict';

  const API_LIST_URL =
    'https://restcountries.com/v3.1/all?fields=name,cca3,capital,region,subregion,population,area,flags,currencies,languages';
  const API_DETAIL_URL = (code) =>
    `https://restcountries.com/v3.1/alpha/${encodeURIComponent(code)}`;

  const PAGE_SIZE = 24;
  const MAX_COMPARE = 3;
  const STORAGE_SAVED = 'wcif_saved_codes_v1';
  const STORAGE_THEME = 'wcif_theme_v1';

  /* Curated offline fallback dataset (used only if live API is unreachable) */
  const FALLBACK_COUNTRIES = [
    {
      cca3: 'IND',
      name: { common: 'India', official: 'Republic of India' },
      capital: ['New Delhi'],
      region: 'Asia',
      subregion: 'Southern Asia',
      population: 1417492000,
      area: 3287590,
      currencies: { INR: { name: 'Indian rupee', symbol: '₹' } },
      languages: { eng: 'English', hin: 'Hindi', tam: 'Tamil' },
      timezones: ['UTC+05:30'],
      borders: ['BGD', 'BTN', 'MMR', 'CHN', 'NPL', 'PAK'],
      car: { side: 'left' },
      idd: { root: '+9', suffixes: ['1'] },
      tld: ['.in'],
      latlng: [20, 77],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      demonyms: { eng: { m: 'Indian', f: 'Indian' } },
      maps: {
        googleMaps: 'https://goo.gl/maps/WSk3fLwG4vtPQetp7',
        openStreetMaps: 'https://www.openstreetmap.org/relation/304716',
      },
      flags: { svg: 'https://flagcdn.com/in.svg', alt: 'Flag of India' },
      palette: ['#FF9933', '#FFFFFF', '#138808'],
    },
    {
      cca3: 'USA',
      name: { common: 'United States', official: 'United States of America' },
      capital: ['Washington, D.C.'],
      region: 'Americas',
      subregion: 'North America',
      population: 340110988,
      area: 9372610,
      currencies: { USD: { name: 'United States dollar', symbol: '$' } },
      languages: { eng: 'English' },
      timezones: ['UTC-12:00', 'UTC-10:00', 'UTC-08:00', 'UTC-07:00', 'UTC-06:00', 'UTC-05:00'],
      borders: ['CAN', 'MEX'],
      car: { side: 'right' },
      idd: { root: '+1', suffixes: [''] },
      tld: ['.us'],
      latlng: [38, -97],
      startOfWeek: 'sunday',
      independent: true,
      unMember: true,
      landlocked: false,
      demonyms: { eng: { m: 'American', f: 'American' } },
      flags: { svg: 'https://flagcdn.com/us.svg', alt: 'Flag of the United States' },
      palette: ['#B22234', '#FFFFFF', '#3C3B6E'],
    },
    {
      cca3: 'CHN',
      name: { common: 'China', official: "People's Republic of China" },
      capital: ['Beijing'],
      region: 'Asia',
      subregion: 'Eastern Asia',
      population: 1408975000,
      area: 9706961,
      currencies: { CNY: { name: 'Chinese yuan', symbol: '¥' } },
      languages: { zho: 'Chinese' },
      timezones: ['UTC+08:00'],
      borders: ['IND', 'JPN', 'PAK', 'RUS', 'VNM', 'NPL', 'BTN', 'MMR'],
      car: { side: 'right' },
      idd: { root: '+8', suffixes: ['6'] },
      tld: ['.cn'],
      latlng: [35, 105],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/cn.svg', alt: 'Flag of China' },
      palette: ['#DE2910', '#FFDE00', '#DE2910'],
    },
    {
      cca3: 'BRA',
      name: { common: 'Brazil', official: 'Federative Republic of Brazil' },
      capital: ['Brasília'],
      region: 'Americas',
      subregion: 'South America',
      population: 212583750,
      area: 8515767,
      currencies: { BRL: { name: 'Brazilian real', symbol: 'R$' } },
      languages: { por: 'Portuguese' },
      timezones: ['UTC-05:00', 'UTC-04:00', 'UTC-03:00', 'UTC-02:00'],
      borders: ['ARG', 'COL', 'PER'],
      car: { side: 'right' },
      idd: { root: '+5', suffixes: ['5'] },
      tld: ['.br'],
      latlng: [-10, -55],
      startOfWeek: 'sunday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/br.svg', alt: 'Flag of Brazil' },
      palette: ['#009C3B', '#FFDF00', '#002776'],
    },
    {
      cca3: 'JPN',
      name: { common: 'Japan', official: 'Japan' },
      capital: ['Tokyo'],
      region: 'Asia',
      subregion: 'Eastern Asia',
      population: 123753041,
      area: 377930,
      currencies: { JPY: { name: 'Japanese yen', symbol: '¥' } },
      languages: { jpn: 'Japanese' },
      timezones: ['UTC+09:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+8', suffixes: ['1'] },
      tld: ['.jp'],
      latlng: [36, 138],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/jp.svg', alt: 'Flag of Japan' },
      palette: ['#FFFFFF', '#BC002D', '#FFFFFF'],
    },
    {
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
      capital: ['Berlin'],
      region: 'Europe',
      subregion: 'Western Europe',
      population: 83491249,
      area: 357114,
      currencies: { EUR: { name: 'Euro', symbol: '€' } },
      languages: { deu: 'German' },
      timezones: ['UTC+01:00'],
      borders: ['CHE', 'FRA', 'NLD', 'POL'],
      car: { side: 'right' },
      idd: { root: '+4', suffixes: ['9'] },
      tld: ['.de'],
      latlng: [51, 9],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/de.svg', alt: 'Flag of Germany' },
      palette: ['#111111', '#DD0000', '#FFCE00'],
    },
    {
      cca3: 'GBR',
      name: { common: 'United Kingdom', official: 'United Kingdom of Great Britain and Northern Ireland' },
      capital: ['London'],
      region: 'Europe',
      subregion: 'Northern Europe',
      population: 69281437,
      area: 242900,
      currencies: { GBP: { name: 'British pound', symbol: '£' } },
      languages: { eng: 'English' },
      timezones: ['UTC+00:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+4', suffixes: ['4'] },
      tld: ['.uk'],
      latlng: [54, -2],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/gb.svg', alt: 'Flag of the United Kingdom' },
      palette: ['#012169', '#FFFFFF', '#C8102E'],
    },
    {
      cca3: 'FRA',
      name: { common: 'France', official: 'French Republic' },
      capital: ['Paris'],
      region: 'Europe',
      subregion: 'Western Europe',
      population: 68605616,
      area: 551695,
      currencies: { EUR: { name: 'Euro', symbol: '€' } },
      languages: { fra: 'French' },
      timezones: ['UTC+01:00'],
      borders: ['DEU', 'ESP', 'ITA', 'CHE'],
      car: { side: 'right' },
      idd: { root: '+3', suffixes: ['3'] },
      tld: ['.fr'],
      latlng: [46, 2],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/fr.svg', alt: 'Flag of France' },
      palette: ['#0055A4', '#FFFFFF', '#EF4135'],
    },
    {
      cca3: 'ITA',
      name: { common: 'Italy', official: 'Italian Republic' },
      capital: ['Rome'],
      region: 'Europe',
      subregion: 'Southern Europe',
      population: 58927633,
      area: 301336,
      currencies: { EUR: { name: 'Euro', symbol: '€' } },
      languages: { ita: 'Italian' },
      timezones: ['UTC+01:00'],
      borders: ['CHE', 'FRA'],
      car: { side: 'right' },
      idd: { root: '+3', suffixes: ['9'] },
      tld: ['.it'],
      latlng: [42.83, 12.83],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/it.svg', alt: 'Flag of Italy' },
      palette: ['#009246', '#FFFFFF', '#CE2B37'],
    },
    {
      cca3: 'CAN',
      name: { common: 'Canada', official: 'Canada' },
      capital: ['Ottawa'],
      region: 'Americas',
      subregion: 'North America',
      population: 41288599,
      area: 9984670,
      currencies: { CAD: { name: 'Canadian dollar', symbol: '$' } },
      languages: { eng: 'English', fra: 'French' },
      timezones: ['UTC-08:00', 'UTC-07:00', 'UTC-06:00', 'UTC-05:00', 'UTC-04:00', 'UTC-03:30'],
      borders: ['USA'],
      car: { side: 'right' },
      idd: { root: '+1', suffixes: [''] },
      tld: ['.ca'],
      latlng: [60, -95],
      startOfWeek: 'sunday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/ca.svg', alt: 'Flag of Canada' },
      palette: ['#FF0000', '#FFFFFF', '#FF0000'],
    },
    {
      cca3: 'AUS',
      name: { common: 'Australia', official: 'Commonwealth of Australia' },
      capital: ['Canberra'],
      region: 'Oceania',
      subregion: 'Australia and New Zealand',
      population: 27204809,
      area: 7692024,
      currencies: { AUD: { name: 'Australian dollar', symbol: '$' } },
      languages: { eng: 'English' },
      timezones: ['UTC+08:00', 'UTC+09:30', 'UTC+10:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+6', suffixes: ['1'] },
      tld: ['.au'],
      latlng: [-27, 133],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/au.svg', alt: 'Flag of Australia' },
      palette: ['#00008B', '#FFFFFF', '#FF0000'],
    },
    {
      cca3: 'ZAF',
      name: { common: 'South Africa', official: 'Republic of South Africa' },
      capital: ['Pretoria', 'Bloemfontein', 'Cape Town'],
      region: 'Africa',
      subregion: 'Southern Africa',
      population: 63015904,
      area: 1221037,
      currencies: { ZAR: { name: 'South African rand', symbol: 'R' } },
      languages: { eng: 'English', zul: 'Zulu', xho: 'Xhosa', afr: 'Afrikaans' },
      timezones: ['UTC+02:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+2', suffixes: ['7'] },
      tld: ['.za'],
      latlng: [-29, 24],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/za.svg', alt: 'Flag of South Africa' },
      palette: ['#007A4D', '#FFB612', '#DE3831'],
    },
    {
      cca3: 'EGY',
      name: { common: 'Egypt', official: 'Arab Republic of Egypt' },
      capital: ['Cairo'],
      region: 'Africa',
      subregion: 'Northern Africa',
      population: 107271260,
      area: 1002450,
      currencies: { EGP: { name: 'Egyptian pound', symbol: '£' } },
      languages: { ara: 'Arabic' },
      timezones: ['UTC+02:00'],
      borders: [],
      car: { side: 'right' },
      idd: { root: '+2', suffixes: ['0'] },
      tld: ['.eg'],
      latlng: [27, 30],
      startOfWeek: 'sunday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/eg.svg', alt: 'Flag of Egypt' },
      palette: ['#CE1126', '#FFFFFF', '#000000'],
    },
    {
      cca3: 'MEX',
      name: { common: 'Mexico', official: 'United Mexican States' },
      capital: ['Mexico City'],
      region: 'Americas',
      subregion: 'North America',
      population: 130294079,
      area: 1964375,
      currencies: { MXN: { name: 'Mexican peso', symbol: '$' } },
      languages: { spa: 'Spanish' },
      timezones: ['UTC-08:00', 'UTC-07:00', 'UTC-06:00'],
      borders: ['USA'],
      car: { side: 'right' },
      idd: { root: '+5', suffixes: ['2'] },
      tld: ['.mx'],
      latlng: [23, -102],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/mx.svg', alt: 'Flag of Mexico' },
      palette: ['#006847', '#FFFFFF', '#CE1126'],
    },
    {
      cca3: 'KOR',
      name: { common: 'South Korea', official: 'Republic of Korea' },
      capital: ['Seoul'],
      region: 'Asia',
      subregion: 'Eastern Asia',
      population: 51717590,
      area: 100210,
      currencies: { KRW: { name: 'South Korean won', symbol: '₩' } },
      languages: { kor: 'Korean' },
      timezones: ['UTC+09:00'],
      borders: [],
      car: { side: 'right' },
      idd: { root: '+8', suffixes: ['2'] },
      tld: ['.kr'],
      latlng: [37, 127.5],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/kr.svg', alt: 'Flag of South Korea' },
      palette: ['#FFFFFF', '#CD2E3A', '#0047A0'],
    },
    {
      cca3: 'ESP',
      name: { common: 'Spain', official: 'Kingdom of Spain' },
      capital: ['Madrid'],
      region: 'Europe',
      subregion: 'Southern Europe',
      population: 48946035,
      area: 505992,
      currencies: { EUR: { name: 'Euro', symbol: '€' } },
      languages: { spa: 'Spanish' },
      timezones: ['UTC+00:00', 'UTC+01:00'],
      borders: ['FRA'],
      car: { side: 'right' },
      idd: { root: '+3', suffixes: ['4'] },
      tld: ['.es'],
      latlng: [40, -4],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/es.svg', alt: 'Flag of Spain' },
      palette: ['#AA151B', '#F1BF00', '#AA151B'],
    },
    {
      cca3: 'NZL',
      name: { common: 'New Zealand', official: 'New Zealand' },
      capital: ['Wellington'],
      region: 'Oceania',
      subregion: 'Australia and New Zealand',
      population: 5348600,
      area: 270467,
      currencies: { NZD: { name: 'New Zealand dollar', symbol: '$' } },
      languages: { eng: 'English', mri: 'Māori' },
      timezones: ['UTC+12:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+6', suffixes: ['4'] },
      tld: ['.nz'],
      latlng: [-41, 174],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/nz.svg', alt: 'Flag of New Zealand' },
      palette: ['#00247D', '#FFFFFF', '#CC142B'],
    },
    {
      cca3: 'KEN',
      name: { common: 'Kenya', official: 'Republic of Kenya' },
      capital: ['Nairobi'],
      region: 'Africa',
      subregion: 'Eastern Africa',
      population: 52428290,
      area: 580367,
      currencies: { KES: { name: 'Kenyan shilling', symbol: 'Sh' } },
      languages: { eng: 'English', swa: 'Swahili' },
      timezones: ['UTC+03:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+2', suffixes: ['54'] },
      tld: ['.ke'],
      latlng: [1, 38],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/ke.svg', alt: 'Flag of Kenya' },
      palette: ['#000000', '#BB0000', '#006600'],
    },
    {
      cca3: 'ARG',
      name: { common: 'Argentina', official: 'Argentine Republic' },
      capital: ['Buenos Aires'],
      region: 'Americas',
      subregion: 'South America',
      population: 46735004,
      area: 2780400,
      currencies: { ARS: { name: 'Argentine peso', symbol: '$' } },
      languages: { spa: 'Spanish' },
      timezones: ['UTC-03:00'],
      borders: ['BRA'],
      car: { side: 'right' },
      idd: { root: '+5', suffixes: ['4'] },
      tld: ['.ar'],
      latlng: [-34, -64],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/ar.svg', alt: 'Flag of Argentina' },
      palette: ['#74ACDF', '#FFFFFF', '#74ACDF'],
    },
    {
      cca3: 'CHE',
      name: { common: 'Switzerland', official: 'Swiss Confederation' },
      capital: ['Bern'],
      region: 'Europe',
      subregion: 'Western Europe',
      population: 9002763,
      area: 41284,
      currencies: { CHF: { name: 'Swiss franc', symbol: 'Fr.' } },
      languages: { deu: 'German', fra: 'French', ita: 'Italian', roh: 'Romansh' },
      timezones: ['UTC+01:00'],
      borders: ['DEU', 'FRA', 'ITA'],
      car: { side: 'right' },
      idd: { root: '+4', suffixes: ['1'] },
      tld: ['.ch'],
      latlng: [47, 8],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: true,
      flags: { svg: 'https://flagcdn.com/ch.svg', alt: 'Flag of Switzerland' },
      palette: ['#D52B1E', '#FFFFFF', '#D52B1E'],
    },
    {
      cca3: 'NGA',
      name: { common: 'Nigeria', official: 'Federal Republic of Nigeria' },
      capital: ['Abuja'],
      region: 'Africa',
      subregion: 'Western Africa',
      population: 223800000,
      area: 923768,
      currencies: { NGN: { name: 'Nigerian naira', symbol: '₦' } },
      languages: { eng: 'English' },
      timezones: ['UTC+01:00'],
      borders: [],
      car: { side: 'right' },
      idd: { root: '+2', suffixes: ['34'] },
      tld: ['.ng'],
      latlng: [10, 8],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/ng.svg', alt: 'Flag of Nigeria' },
      palette: ['#008751', '#FFFFFF', '#008751'],
    },
    {
      cca3: 'SGP',
      name: { common: 'Singapore', official: 'Republic of Singapore' },
      capital: ['Singapore'],
      region: 'Asia',
      subregion: 'South-Eastern Asia',
      population: 6036900,
      area: 710,
      currencies: { SGD: { name: 'Singapore dollar', symbol: '$' } },
      languages: { eng: 'English', zho: 'Chinese', msa: 'Malay', tam: 'Tamil' },
      timezones: ['UTC+08:00'],
      borders: [],
      car: { side: 'left' },
      idd: { root: '+6', suffixes: ['5'] },
      tld: ['.sg'],
      latlng: [1.36, 103.8],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/sg.svg', alt: 'Flag of Singapore' },
      palette: ['#EF3340', '#FFFFFF', '#EF3340'],
    },
    {
      cca3: 'NOR',
      name: { common: 'Norway', official: 'Kingdom of Norway' },
      capital: ['Oslo'],
      region: 'Europe',
      subregion: 'Northern Europe',
      population: 5594340,
      area: 323802,
      currencies: { NOK: { name: 'Norwegian krone', symbol: 'kr' } },
      languages: { nno: 'Norwegian Nynorsk', nob: 'Norwegian Bokmål' },
      timezones: ['UTC+01:00'],
      borders: [],
      car: { side: 'right' },
      idd: { root: '+4', suffixes: ['7'] },
      tld: ['.no'],
      latlng: [62, 10],
      startOfWeek: 'monday',
      independent: true,
      unMember: true,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/no.svg', alt: 'Flag of Norway' },
      palette: ['#BA0C2F', '#FFFFFF', '#00205B'],
    },
    {
      cca3: 'ATA',
      name: { common: 'Antarctica', official: 'Antarctica' },
      capital: [],
      region: 'Antarctic',
      subregion: '',
      population: 1000,
      area: 14000000,
      currencies: {},
      languages: {},
      timezones: ['UTC-03:00', 'UTC+00:00', 'UTC+05:00', 'UTC+12:00'],
      borders: [],
      car: { side: 'right' },
      idd: {},
      tld: ['.aq'],
      latlng: [-90, 0],
      startOfWeek: 'monday',
      independent: false,
      unMember: false,
      landlocked: false,
      flags: { svg: 'https://flagcdn.com/aq.svg', alt: 'Flag of Antarctica' },
      palette: ['#3A75C4', '#FFFFFF', '#3A75C4'],
    },
  ];

  /* Application State */
  const state = {
    countries: [],
    byCode: new Map(),
    detailCache: new Map(),
    filtered: [],
    visibleCount: PAGE_SIZE,
    search: '',
    region: 'All',
    sort: 'pop-desc',
    savedOnly: false,
    savedCodes: loadSavedCodes(),
    compareCodes: [],
    usingFallback: false,
    activeDetailCode: null,
    toastTimer: null,
  };

  /* DOM References */
  const el = {
    brandHome: document.getElementById('brand-home'),
    searchInput: document.getElementById('search-input'),
    searchShortcut: document.getElementById('search-shortcut'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    regionChips: document.getElementById('region-chips'),
    sortSelect: document.getElementById('sort-select'),
    resultsMeta: document.getElementById('results-meta'),
    grid: document.getElementById('countries-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDescription: document.getElementById('empty-description'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    loadMoreWrap: document.getElementById('load-more-wrap'),
    loadMoreBtn: document.getElementById('load-more-btn'),
    loadMoreMeta: document.getElementById('load-more-meta'),
    statusBanner: document.getElementById('status-banner'),
    statusBannerText: document.getElementById('status-banner-text'),
    retryFetchBtn: document.getElementById('retry-fetch-btn'),
    savedBanner: document.getElementById('saved-banner'),
    exitSavedBtn: document.getElementById('exit-saved-btn'),
    toggleSavedBtn: document.getElementById('toggle-saved-btn'),
    savedCount: document.getElementById('saved-count'),
    openCompareBtn: document.getElementById('open-compare-btn'),
    compareCount: document.getElementById('compare-count'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    detailModal: document.getElementById('detail-modal'),
    detailContent: document.getElementById('detail-content'),
    closeDetailBtn: document.getElementById('close-detail-btn'),
    compareModal: document.getElementById('compare-modal'),
    compareContent: document.getElementById('compare-content'),
    closeCompareBtn: document.getElementById('close-compare-btn'),
    clearCompareBtn: document.getElementById('clear-compare-btn'),
    toast: document.getElementById('toast'),
  };

  /* Utilities
     ======================================================================== */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(num) {
    if (typeof num !== 'number' || !Number.isFinite(num)) return '—';
    return new Intl.NumberFormat('en-US').format(num);
  }

  function formatArea(area) {
    if (typeof area !== 'number' || !Number.isFinite(area) || area <= 0) return '—';
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(area)} km²`;
  }

  function getDensity(country) {
    if (!country.area || country.area <= 0) return 0;
    return (country.population || 0) / country.area;
  }

  function formatDensity(country) {
    const density = getDensity(country);
    if (!density) return '—';
    if (density < 0.1) return `${density.toFixed(2)} / km²`;
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(density)} / km²`;
  }

  function getCapitalText(country) {
    if (!Array.isArray(country.capital) || country.capital.length === 0) return 'None';
    return country.capital.join(', ');
  }

  function getCurrencyText(country) {
    const entries = Object.entries(country.currencies || {});
    if (entries.length === 0) return 'None';
    return entries
      .map(([code, cur]) => `${cur.name}${cur.symbol ? ` (${cur.symbol})` : ''} — ${code}`)
      .join(', ');
  }

  function getLanguagesText(country) {
    const values = Object.values(country.languages || {});
    if (values.length === 0) return 'None listed';
    return values.join(', ');
  }

  function getCallingCode(country) {
    if (!country.idd || !country.idd.root) return '—';
    const suffixes = country.idd.suffixes || [];
    if (suffixes.length === 0) return country.idd.root;
    if (suffixes.length === 1) return `${country.idd.root}${suffixes[0]}`;
    if (suffixes.length <= 4) {
      return suffixes.map((s) => `${country.idd.root}${s}`).join(', ');
    }
    return `${country.idd.root} (${suffixes.length} prefixes)`;
  }

  function buildFallbackFlagUri(country) {
    const colors = country.palette || ['#0f4c5c', '#e6e2d8', '#c8643c'];
    const code = escapeHtml(country.cca3 || '???');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
      <rect width="320" height="67" fill="${colors[0]}"/>
      <rect y="67" width="320" height="66" fill="${colors[1]}"/>
      <rect y="133" width="320" height="67" fill="${colors[2]}"/>
      <rect x="118" y="76" width="84" height="48" rx="8" fill="rgba(18,22,28,0.72)"/>
      <text x="160" y="107" text-anchor="middle" font-family="monospace" font-size="22" font-weight="700" fill="#fff">${code}</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
  }

  function getFlagUrl(country) {
    return (country.flags && (country.flags.svg || country.flags.png)) || buildFallbackFlagUri(country);
  }

  function buildSearchBlob(country) {
    const currencyParts = Object.entries(country.currencies || {}).flatMap(([code, c]) => [
      code,
      c.name || '',
    ]);
    const languageParts = Object.values(country.languages || {});
    return [
      country.name?.common || '',
      country.name?.official || '',
      country.cca3 || '',
      country.region || '',
      country.subregion || '',
      ...(country.capital || []),
      ...currencyParts,
      ...languageParts,
    ]
      .join(' ')
      .toLowerCase();
  }

  function loadSavedCodes() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function persistSavedCodes() {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify([...state.savedCodes]));
    } catch {
      /* Ignore storage quota errors */
    }
  }

  function showToast(message) {
    clearTimeout(state.toastTimer);
    el.toast.textContent = message;
    el.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  /* Theme Handling
     ======================================================================== */
  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_THEME);
    } catch {
      saved = null;
    }
    const preferred =
      saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', preferred);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_THEME, next);
    } catch {
      /* Ignore storage errors */
    }
  }

  /* Data Loading
     ======================================================================== */
  function renderSkeletons(count = 12) {
    el.emptyState.hidden = true;
    el.loadMoreWrap.hidden = true;
    el.grid.innerHTML = Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton-flag"></div>
          <div class="skeleton-body">
            <div class="skeleton-line w-65"></div>
            <div class="skeleton-line w-40"></div>
            <div class="skeleton-line w-85"></div>
            <div class="skeleton-line w-70"></div>
          </div>
        </div>`
      )
      .join('');
  }

  function hydrateCountries(list, isFallback) {
    state.usingFallback = isFallback;
    state.countries = list.map((c) => ({
      ...c,
      _search: buildSearchBlob(c),
    }));
    state.byCode = new Map(state.countries.map((c) => [c.cca3, c]));

    if (isFallback) {
      state.countries.forEach((c) => state.detailCache.set(c.cca3, c));
      el.statusBannerText.textContent =
        'Live API is unavailable — showing a built-in snapshot of 24 major countries.';
      el.statusBanner.hidden = false;
    } else {
      el.statusBanner.hidden = true;
    }

    updateBadges();
    applyFiltersAndRender();
  }

  async function loadCountries() {
    renderSkeletons(12);
    el.resultsMeta.textContent = 'Loading atlas…';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    try {
      const response = await fetch(API_LIST_URL, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('Empty payload');
      hydrateCountries(data, false);
    } catch {
      clearTimeout(timer);
      hydrateCountries(FALLBACK_COUNTRIES, true);
    }
  }

  /* Filtering & Sorting
     ======================================================================== */
  function applyFiltersAndRender(resetPage = true) {
    const query = state.search.trim().toLowerCase();

    let result = state.countries.filter((country) => {
      if (state.savedOnly && !state.savedCodes.has(country.cca3)) return false;
      if (state.region !== 'All' && country.region !== state.region) return false;
      if (query && !country._search.includes(query)) return false;
      return true;
    });

    switch (state.sort) {
      case 'pop-desc':
        result.sort((a, b) => (b.population || 0) - (a.population || 0));
        break;
      case 'pop-asc':
        result.sort((a, b) => (a.population || 0) - (b.population || 0));
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.common.localeCompare(b.name.common));
        break;
      case 'name-desc':
        result.sort((a, b) => b.name.common.localeCompare(a.name.common));
        break;
      case 'area-desc':
        result.sort((a, b) => (b.area || 0) - (a.area || 0));
        break;
      case 'density-desc':
        result.sort((a, b) => getDensity(b) - getDensity(a));
        break;
    }

    state.filtered = result;
    if (resetPage) state.visibleCount = PAGE_SIZE;

    renderGrid();
  }

  function updateBadges() {
    const sCount = state.savedCodes.size;
    el.savedCount.textContent = String(sCount);
    el.savedCount.hidden = sCount === 0;

    const cCount = state.compareCodes.length;
    el.compareCount.textContent = String(cCount);
    el.compareCount.hidden = cCount === 0;

    el.toggleSavedBtn.setAttribute('aria-pressed', String(state.savedOnly));
    el.savedBanner.hidden = !state.savedOnly;
  }

  /* Rendering Grid
     ======================================================================== */
  function renderGrid() {
    const total = state.filtered.length;
    el.resultsMeta.textContent =
      total === 1 ? '1 country found' : `${formatNumber(total)} countries found`;

    if (total === 0) {
      el.grid.innerHTML = '';
      el.loadMoreWrap.hidden = true;
      el.emptyState.hidden = false;

      if (state.savedOnly && state.savedCodes.size === 0) {
        el.emptyTitle.textContent = 'No saved countries yet';
        el.emptyDescription.textContent =
          'Click the bookmark icon on any country card to keep it handy here.';
      } else {
        el.emptyTitle.textContent = 'No matching countries found';
        el.emptyDescription.textContent =
          'Try searching by a different name, capital city, language, or clear your region filter.';
      }
      return;
    }

    el.emptyState.hidden = true;
    const slice = state.filtered.slice(0, state.visibleCount);

    el.grid.innerHTML = slice
      .map((country) => {
        const code = escapeHtml(country.cca3);
        const name = escapeHtml(country.name?.common || 'Unknown');
        const region = escapeHtml(country.region || 'Other');
        const capital = escapeHtml(getCapitalText(country));
        const pop = formatNumber(country.population);
        const area = formatArea(country.area);
        const isSaved = state.savedCodes.has(country.cca3);
        const isCompared = state.compareCodes.includes(country.cca3);
        const flagAlt = escapeHtml(country.flags?.alt || `Flag of ${country.name?.common}`);
        const flagUrl = escapeHtml(getFlagUrl(country));

        return `
        <article class="country-card" data-code="${code}">
          <div class="card-quick-actions">
            <button
              type="button"
              class="quick-btn ${isSaved ? 'active active-save' : ''}"
              data-action="save"
              data-code="${code}"
              aria-label="${isSaved ? `Remove ${name} from saved` : `Save ${name}`}"
              title="${isSaved ? 'Saved' : 'Save country'}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
            </button>
            <button
              type="button"
              class="quick-btn ${isCompared ? 'active' : ''}"
              data-action="compare"
              data-code="${code}"
              aria-label="${isCompared ? `Remove ${name} from compare` : `Add ${name} to compare`}"
              title="${isCompared ? 'In comparison' : 'Add to compare'}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="7" height="16" rx="1.5"></rect>
                <rect x="14" y="4" width="7" height="16" rx="1.5"></rect>
              </svg>
            </button>
          </div>

          <button type="button" class="card-main-btn" data-action="detail" data-code="${code}">
            <div class="flag-frame">
              <img
                src="${flagUrl}"
                alt="${flagAlt}"
                loading="lazy"
                decoding="async"
                onerror="this.onerror=null;this.src='${buildFallbackFlagUri(country)}';"
              />
            </div>
            <div class="card-body">
              <div class="card-head">
                <h2 class="card-title">${name}</h2>
                <span class="iso-tag">${code}</span>
              </div>
              <span class="card-region">${region}</span>
              <dl class="card-stats">
                <div class="stat-row">
                  <dt>Capital</dt>
                  <dd>${capital}</dd>
                </div>
                <div class="stat-row">
                  <dt>Population</dt>
                  <dd>${pop}</dd>
                </div>
                <div class="stat-row">
                  <dt>Area</dt>
                  <dd>${area}</dd>
                </div>
              </dl>
            </div>
          </button>
        </article>`;
      })
      .join('');

    const remaining = total - slice.length;
    if (remaining > 0) {
      el.loadMoreWrap.hidden = false;
      el.loadMoreBtn.textContent = `Load ${Math.min(remaining, PAGE_SIZE)} more countries`;
      el.loadMoreMeta.textContent = `Showing ${formatNumber(slice.length)} of ${formatNumber(total)}`;
    } else {
      el.loadMoreWrap.hidden = true;
    }
  }

  /* Save & Compare Toggles
     ======================================================================== */
  function toggleSave(code) {
    const country = state.byCode.get(code);
    if (!country) return;

    if (state.savedCodes.has(code)) {
      state.savedCodes.delete(code);
      showToast(`Removed ${country.name.common} from Saved`);
    } else {
      state.savedCodes.add(code);
      showToast(`Saved ${country.name.common}`);
    }

    persistSavedCodes();
    updateBadges();
    applyFiltersAndRender(false);

    if (state.activeDetailCode === code && !el.detailModal.hidden) {
      renderDetailModal(state.detailCache.get(code) || country, !state.detailCache.has(code));
    }
  }

  function toggleCompare(code) {
    const country = state.byCode.get(code);
    if (!country) return;

    const idx = state.compareCodes.indexOf(code);
    if (idx !== -1) {
      state.compareCodes.splice(idx, 1);
      showToast(`Removed ${country.name.common} from Compare`);
    } else {
      if (state.compareCodes.length >= MAX_COMPARE) {
        showToast(`You can compare up to ${MAX_COMPARE} countries at once.`);
        return;
      }
      state.compareCodes.push(code);
      showToast(`Added ${country.name.common} to Compare (${state.compareCodes.length}/${MAX_COMPARE})`);
    }

    updateBadges();
    renderGrid();

    if (state.activeDetailCode === code && !el.detailModal.hidden) {
      renderDetailModal(state.detailCache.get(code) || country, !state.detailCache.has(code));
    }
    if (!el.compareModal.hidden) {
      renderCompareModal();
    }
  }

  /* Detail Modal
     ======================================================================== */
  function renderDetailModal(country, isLoadingExtra) {
    const code = country.cca3;
    const isSaved = state.savedCodes.has(code);
    const isCompared = state.compareCodes.includes(code);
    const flagUrl = escapeHtml(getFlagUrl(country));
    const flagAlt = escapeHtml(country.flags?.alt || `Flag of ${country.name.common}`);
    const coatUrl = country.coatOfArms?.svg || country.coatOfArms?.png || '';
    const demonym = country.demonyms?.eng?.m || country.demonyms?.eng?.f || '—';
    const latlng =
      Array.isArray(country.latlng) && country.latlng.length === 2
        ? `${country.latlng[0].toFixed(2)}°, ${country.latlng[1].toFixed(2)}°`
        : '—';
    const timezones = Array.isArray(country.timezones) && country.timezones.length
      ? country.timezones.slice(0, 6).join(', ') +
        (country.timezones.length > 6 ? ` (+${country.timezones.length - 6} more)` : '')
      : '—';
    const tld = Array.isArray(country.tld) && country.tld.length ? country.tld.join(', ') : '—';
    const driveSide = country.car?.side
      ? `${country.car.side.charAt(0).toUpperCase()}${country.car.side.slice(1)}-hand traffic`
      : '—';
    const startOfWeek = country.startOfWeek
      ? `${country.startOfWeek.charAt(0).toUpperCase()}${country.startOfWeek.slice(1)}`
      : '—';
    const borders = Array.isArray(country.borders) ? country.borders : [];

    const pills = [];
    if (country.independent === true) pills.push('Independent');
    if (country.unMember === true) pills.push('UN Member');
    if (country.landlocked === true) pills.push('Landlocked');

    el.detailContent.innerHTML = `
      <div class="detail-hero">
        <div class="detail-visual">
          <img
            class="detail-flag"
            src="${flagUrl}"
            alt="${flagAlt}"
            onerror="this.onerror=null;this.src='${buildFallbackFlagUri(country)}';"
          />
          ${
            coatUrl
              ? `<div class="coat-row">
                  <img class="coat-img" src="${escapeHtml(coatUrl)}" alt="Coat of arms of ${escapeHtml(country.name.common)}" />
                  <span>Coat of arms</span>
                </div>`
              : ''
          }
        </div>

        <div>
          <div class="detail-eyebrow">
            <span class="detail-region">${escapeHtml(country.region || 'Global')}${country.subregion ? ` · ${escapeHtml(country.subregion)}` : ''}</span>
            <span class="iso-tag">${escapeHtml(code)}</span>
            ${pills.map((p) => `<span class="detail-pill">${escapeHtml(p)}</span>`).join('')}
          </div>

          <h2 id="modal-country-name" class="detail-title">${escapeHtml(country.name.common)}</h2>
          <p class="detail-official">${escapeHtml(country.name.official || '')}</p>

          <div class="detail-actions">
            <button type="button" class="${isSaved ? 'primary-btn' : 'secondary-btn'}" data-modal-save="${escapeHtml(code)}">
              ${isSaved ? 'Saved' : 'Save country'}
            </button>
            <button type="button" class="${isCompared ? 'primary-btn' : 'secondary-btn'}" data-modal-compare="${escapeHtml(code)}">
              ${isCompared ? 'In comparison' : 'Add to compare'}
            </button>
          </div>

          <div class="detail-metrics">
            <div class="metric-item">
              <span class="metric-label">Population</span>
              <span class="metric-value">${formatNumber(country.population)}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Area</span>
              <span class="metric-value">${formatArea(country.area)}</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Density</span>
              <span class="metric-value">${formatDensity(country)}</span>
            </div>
          </div>
        </div>
      </div>

      <dl class="detail-grid">
        <div class="info-item">
          <dt>Capital</dt>
          <dd>${escapeHtml(getCapitalText(country))}</dd>
        </div>
        <div class="info-item">
          <dt>Currencies</dt>
          <dd>${escapeHtml(getCurrencyText(country))}</dd>
        </div>
        <div class="info-item">
          <dt>Languages</dt>
          <dd>${escapeHtml(getLanguagesText(country))}</dd>
        </div>
        <div class="info-item">
          <dt>Timezones</dt>
          <dd>${escapeHtml(timezones)}</dd>
        </div>
        <div class="info-item">
          <dt>Calling Code</dt>
          <dd>${escapeHtml(getCallingCode(country))}</dd>
        </div>
        <div class="info-item">
          <dt>Driving Side</dt>
          <dd>${escapeHtml(driveSide)}</dd>
        </div>
        <div class="info-item">
          <dt>Top-Level Domain</dt>
          <dd>${escapeHtml(tld)}</dd>
        </div>
        <div class="info-item">
          <dt>Coordinates</dt>
          <dd>${escapeHtml(latlng)}</dd>
        </div>
        <div class="info-item">
          <dt>Demonym</dt>
          <dd>${escapeHtml(demonym)}</dd>
        </div>
        <div class="info-item">
          <dt>Start of Week</dt>
          <dd>${escapeHtml(startOfWeek)}</dd>
        </div>
      </dl>

      ${isLoadingExtra ? '<p class="detail-loading">Loading bordering nations, timezones, and map links…</p>' : ''}

      <div class="detail-section">
        <h3 class="detail-section-title">Bordering Countries</h3>
        ${
          borders.length
            ? `<div class="border-chips">
                ${borders
                  .map((bCode) => {
                    const neighbor = state.byCode.get(bCode);
                    if (!neighbor) return `<span class="detail-pill">${escapeHtml(bCode)}</span>`;
                    return `<button type="button" class="border-chip" data-border-code="${escapeHtml(bCode)}">${escapeHtml(neighbor.name.common)}</button>`;
                  })
                  .join('')}
              </div>`
            : `<span style="font-size:0.9rem;color:var(--text-secondary);">No land borders recorded.</span>`
        }
      </div>

      ${
        country.maps?.googleMaps || country.maps?.openStreetMaps
          ? `<div class="detail-section">
              <h3 class="detail-section-title">Maps</h3>
              <div class="map-links">
                ${
                  country.maps.googleMaps
                    ? `<a href="${escapeHtml(country.maps.googleMaps)}" target="_blank" rel="noopener noreferrer" class="secondary-btn">Open in Google Maps</a>`
                    : ''
                }
                ${
                  country.maps.openStreetMaps
                    ? `<a href="${escapeHtml(country.maps.openStreetMaps)}" target="_blank" rel="noopener noreferrer" class="secondary-btn">OpenStreetMap</a>`
                    : ''
                }
              </div>
            </div>`
          : ''
      }
    `;
  }

  async function openDetailModal(code) {
    const base = state.byCode.get(code);
    if (!base) return;

    state.activeDetailCode = code;
    document.body.style.overflow = 'hidden';
    el.detailModal.hidden = false;

    const cached = state.detailCache.get(code);
    if (cached) {
      renderDetailModal(cached, false);
      el.closeDetailBtn.focus();
      return;
    }

    renderDetailModal(base, true);
    el.closeDetailBtn.focus();

    try {
      const response = await fetch(API_DETAIL_URL(code));
      if (!response.ok) throw new Error('Detail fetch failed');
      const payload = await response.json();
      const full = Array.isArray(payload) ? payload[0] : payload;
      if (full) {
        const merged = { ...base, ...full };
        state.detailCache.set(code, merged);
        if (state.activeDetailCode === code && !el.detailModal.hidden) {
          renderDetailModal(merged, false);
        }
      }
    } catch {
      if (state.activeDetailCode === code && !el.detailModal.hidden) {
        renderDetailModal(base, false);
      }
    }
  }

  function closeDetailModal() {
    el.detailModal.hidden = true;
    state.activeDetailCode = null;
    if (el.compareModal.hidden) document.body.style.overflow = '';
  }

  /* Compare Modal
     ======================================================================== */
  function renderCompareModal() {
    const items = state.compareCodes
      .map((code) => state.detailCache.get(code) || state.byCode.get(code))
      .filter(Boolean);

    el.clearCompareBtn.hidden = items.length === 0;

    if (items.length === 0) {
      el.compareContent.innerHTML = `
        <div class="compare-empty">
          <p>No countries selected yet.</p>
          <p style="font-size:0.86rem;color:var(--text-muted);margin-top:6px;">
            Use the compare icon on any country card or inside a detail view to add up to 3 nations.
          </p>
        </div>`;
      return;
    }

    const maxPop = Math.max(...items.map((c) => c.population || 0), 1);
    const maxArea = Math.max(...items.map((c) => c.area || 0), 1);
    const maxDensity = Math.max(...items.map((c) => getDensity(c)), 1);

    el.compareContent.innerHTML = `
      <div class="compare-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th class="compare-label-col">Country</th>
              ${items
                .map(
                  (c) => `
                <th>
                  <div class="compare-country-head">
                    <div class="compare-flag-wrap">
                      <img src="${escapeHtml(getFlagUrl(c))}" alt="${escapeHtml(c.flags?.alt || c.name.common)}" onerror="this.onerror=null;this.src='${buildFallbackFlagUri(c)}';" />
                    </div>
                    <div class="compare-country-row">
                      <span class="compare-name">${escapeHtml(c.name.common)}</span>
                      <button type="button" class="compare-remove" data-remove-compare="${escapeHtml(c.cca3)}" aria-label="Remove ${escapeHtml(c.name.common)}">&times;</button>
                    </div>
                  </div>
                </th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="compare-label-col">Region</td>
              ${items.map((c) => `<td>${escapeHtml(c.region || '—')}${c.subregion ? `<br><span style="color:var(--text-muted);font-size:0.82rem;">${escapeHtml(c.subregion)}</span>` : ''}</td>`).join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Capital</td>
              ${items.map((c) => `<td>${escapeHtml(getCapitalText(c))}</td>`).join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Population</td>
              ${items
                .map((c) => {
                  const pct = Math.round(((c.population || 0) / maxPop) * 100);
                  return `<td>
                    <strong style="font-family:var(--font-mono);font-size:0.86rem;">${formatNumber(c.population)}</strong>
                    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                  </td>`;
                })
                .join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Area</td>
              ${items
                .map((c) => {
                  const pct = Math.round(((c.area || 0) / maxArea) * 100);
                  return `<td>
                    <strong style="font-family:var(--font-mono);font-size:0.86rem;">${formatArea(c.area)}</strong>
                    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                  </td>`;
                })
                .join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Density</td>
              ${items
                .map((c) => {
                  const pct = Math.round((getDensity(c) / maxDensity) * 100);
                  return `<td>
                    <strong style="font-family:var(--font-mono);font-size:0.86rem;">${formatDensity(c)}</strong>
                    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                  </td>`;
                })
                .join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Currencies</td>
              ${items.map((c) => `<td>${escapeHtml(getCurrencyText(c))}</td>`).join('')}
            </tr>
            <tr>
              <td class="compare-label-col">Languages</td>
              ${items.map((c) => `<td>${escapeHtml(getLanguagesText(c))}</td>`).join('')}
            </tr>
          </tbody>
        </table>
      </div>`;
  }

  function openCompareModal() {
    document.body.style.overflow = 'hidden';
    el.compareModal.hidden = false;
    renderCompareModal();
    el.closeCompareBtn.focus();
  }

  function closeCompareModal() {
    el.compareModal.hidden = true;
    if (el.detailModal.hidden) document.body.style.overflow = '';
  }

  /* Event Wiring
     ======================================================================== */
  function bindEvents() {
    // Search input with instant filtering
    el.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      const hasQuery = state.search.length > 0;
      el.clearSearchBtn.hidden = !hasQuery;
      el.searchShortcut.hidden = hasQuery;
      applyFiltersAndRender();
    });

    el.clearSearchBtn.addEventListener('click', () => {
      state.search = '';
      el.searchInput.value = '';
      el.clearSearchBtn.hidden = true;
      el.searchShortcut.hidden = false;
      el.searchInput.focus();
      applyFiltersAndRender();
    });

    // Region filter chips
    el.regionChips.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      state.region = btn.dataset.region;
      el.regionChips.querySelectorAll('.chip').forEach((chip) => {
        const active = chip === btn;
        chip.classList.toggle('active', active);
        chip.setAttribute('aria-selected', String(active));
      });
      applyFiltersAndRender();
    });

    // Sort select
    el.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      applyFiltersAndRender();
    });

    // Reset filters
    el.resetFiltersBtn.addEventListener('click', () => {
      state.search = '';
      state.region = 'All';
      state.savedOnly = false;
      el.searchInput.value = '';
      el.clearSearchBtn.hidden = true;
      el.searchShortcut.hidden = false;
      el.regionChips.querySelectorAll('.chip').forEach((chip) => {
        const active = chip.dataset.region === 'All';
        chip.classList.toggle('active', active);
        chip.setAttribute('aria-selected', String(active));
      });
      updateBadges();
      applyFiltersAndRender();
    });

    // Home brand click resets view cleanly
    el.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      state.savedOnly = false;
      updateBadges();
      applyFiltersAndRender();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Saved view toggles
    el.toggleSavedBtn.addEventListener('click', () => {
      state.savedOnly = !state.savedOnly;
      updateBadges();
      applyFiltersAndRender();
    });

    el.exitSavedBtn.addEventListener('click', () => {
      state.savedOnly = false;
      updateBadges();
      applyFiltersAndRender();
    });

    // Compare button
    el.openCompareBtn.addEventListener('click', openCompareModal);
    el.closeCompareBtn.addEventListener('click', closeCompareModal);
    el.clearCompareBtn.addEventListener('click', () => {
      state.compareCodes = [];
      updateBadges();
      renderGrid();
      renderCompareModal();
    });

    // Theme toggle
    el.themeToggleBtn.addEventListener('click', toggleTheme);

    // Retry live data
    el.retryFetchBtn.addEventListener('click', loadCountries);

    // Load more
    el.loadMoreBtn.addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      renderGrid();
    });

    // Grid event delegation
    el.grid.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const { action, code } = actionBtn.dataset;
      if (action === 'detail') openDetailModal(code);
      if (action === 'save') toggleSave(code);
      if (action === 'compare') toggleCompare(code);
    });

    // Detail modal interactions
    el.closeDetailBtn.addEventListener('click', closeDetailModal);
    el.detailModal.addEventListener('click', (e) => {
      if (e.target === el.detailModal) closeDetailModal();
      const borderBtn = e.target.closest('[data-border-code]');
      if (borderBtn) openDetailModal(borderBtn.dataset.borderCode);
      const saveBtn = e.target.closest('[data-modal-save]');
      if (saveBtn) toggleSave(saveBtn.dataset.modalSave);
      const compBtn = e.target.closest('[data-modal-compare]');
      if (compBtn) toggleCompare(compBtn.dataset.modalCompare);
    });

    // Compare modal interactions
    el.compareModal.addEventListener('click', (e) => {
      if (e.target === el.compareModal) closeCompareModal();
      const rmBtn = e.target.closest('[data-remove-compare]');
      if (rmBtn) toggleCompare(rmBtn.dataset.removeCompare);
    });

    // Keyboard shortcuts: '/' focuses search, 'Escape' closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.detailModal.hidden) closeDetailModal();
        else if (!el.compareModal.hidden) closeCompareModal();
        return;
      }

      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        el.searchInput.focus();
      }
    });
  }

  /* Initialize
     ======================================================================== */
  initTheme();
  bindEvents();
  loadCountries();
})();
