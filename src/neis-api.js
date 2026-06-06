const https = require('https');
const { URL } = require('url');

const API_KEY = '3aeace82f952472ab2151a44cf0e736b';
const API_BASE = 'https://open.neis.go.kr/hub';

const officeList = [
  { code: 'B10', name: '서울특별시교육청' },
  { code: 'C10', name: '부산광역시교육청' },
  { code: 'D10', name: '대구광역시교육청' },
  { code: 'E10', name: '인천광역시교육청' },
  { code: 'F10', name: '광주광역시교육청' },
  { code: 'G10', name: '대전광역시교육청' },
  { code: 'H10', name: '울산광역시교육청' },
  { code: 'I10', name: '세종특별자치시교육청' },
  { code: 'J10', name: '경기도교육청' },
  { code: 'K10', name: '강원도교육청' },
  { code: 'M10', name: '충청북도교육청' },
  { code: 'N10', name: '충청남도교육청' },
  { code: 'P10', name: '전라북도교육청' },
  { code: 'Q10', name: '전라남도교육청' },
  { code: 'R10', name: '경상북도교육청' },
  { code: 'S10', name: '경상남도교육청' },
  { code: 'T10', name: '제주특별자치도교육청' }
];

function getJSON(urlStr) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const req = https.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(new Error(`JSON parse error: ${err.message}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Request timeout'));
    });
    req.setTimeout(10000);
  });
}

async function searchSchools(officeCode, schoolName) {
  if (!officeCode || !schoolName) {
    throw new Error('교육청과 학교명을 모두 입력해주세요.');
  }

  const url = `${API_BASE}/schoolInfo?KEY=${API_KEY}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${encodeURIComponent(
    officeCode
  )}&SCHUL_NM=${encodeURIComponent(schoolName)}`;
  const response = await getJSON(url);
  const rows = Array.isArray(response?.schoolInfo) && response.schoolInfo.length > 1 && Array.isArray(response.schoolInfo[1].row)
    ? response.schoolInfo[1].row
    : [];
  return rows.map((row) => ({
    code: row.SD_SCHUL_CODE,
    name: row.SCHUL_NM,
    officeCode: row.ATPT_OFCDC_SC_CODE,
    officeName: row.ATPT_OFCDC_SC_NM
  }));
}

async function getWeeklyMealInfo(officeCode, schoolCode, ymd) {
  if (!officeCode || !schoolCode) {
    throw new Error('학교가 선택되지 않았습니다.');
  }

  // Accept ymd in YYYYMMDD or YYYY-MM-DD
  const base = String(ymd).replace(/-/g, '');
  if (!/^[0-9]{8}$/.test(base)) {
    throw new Error('유효한 기준일을 입력하세요 (YYYYMMDD).');
  }

  function ymdToDate(s) {
    return new Date(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)));
  }

  function dateToYmd(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  }

  // compute monday of the week containing base
  const baseDate = ymdToDate(base);
  const day = baseDate.getDay();
  const offset = day === 0 ? -6 : 1 - day; // Sunday->previous Monday
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() + offset);

  const dates = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return dateToYmd(d);
  });

  // fetch meal data for each weekday in parallel
  const promises = dates.map(async (d) => {
    const url = `${API_BASE}/mealServiceDietInfo?KEY=${API_KEY}&Type=json&pIndex=1&pSize=100&ATPT_OFCDC_SC_CODE=${encodeURIComponent(
      officeCode
    )}&SD_SCHUL_CODE=${encodeURIComponent(schoolCode)}&MLSV_YMD=${encodeURIComponent(d)}&MMEAL_SC_CODE=2`;
    try {
      const response = await getJSON(url);
      const rows = Array.isArray(response?.mealServiceDietInfo) && response.mealServiceDietInfo.length > 1 && Array.isArray(response.mealServiceDietInfo[1].row)
        ? response.mealServiceDietInfo[1].row
        : [];
      return rows.map((row) => ({ date: row.MLSV_YMD, menu: row.DDISH_NM, mealType: row.MMEAL_SC_CODE }));
    } catch (e) {
      return [];
    }
  });

  const results = await Promise.all(promises);
  // flatten and deduplicate by date
  const flat = results.flat();
  const byDate = {};
  flat.forEach((r) => {
    if (r && r.date) byDate[r.date] = r;
  });
  return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
}

module.exports = {
  officeList,
  searchSchools,
  getWeeklyMealInfo
};
