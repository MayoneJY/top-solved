import { gotScraping } from 'got-scraping';

const SOLVED_API_BASE_URL = 'https://solved.ac/api/v3/user';
const REQUEST_TIMEOUT_MS = 4000;

export async function fetchSolvedUser(handle, httpClient = gotScraping) {
  const top100Url = new URL(`${SOLVED_API_BASE_URL}/top_100`);
  top100Url.searchParams.set('handle', handle);

  const showUrl = new URL(`${SOLVED_API_BASE_URL}/show`);
  showUrl.searchParams.set('handle', handle);

  try {
    const [top100, show] = await Promise.all([
      requestJson(top100Url, httpClient),
      requestJson(showUrl, httpClient)
    ]);

    const levels = parseLevels(top100.body);
    const tier = parseTier(show.body);

    return {
      ok: true,
      levels,
      tier
    };
  } catch (error) {
    console.error(`solved.ac 조회 실패: ${error.message}`);

    return {
      ok: false,
      levels: [],
      tier: 0
    };
  }
}

async function requestJson(url, httpClient) {
  const response = await httpClient(url, {
    responseType: 'json',
    throwHttpErrors: false,
    timeout: {
      request: REQUEST_TIMEOUT_MS
    },
    retry: {
      limit: 0
    }
  });

  if (response.statusCode !== 200) {
    throw new Error(`solved.ac 상태 코드 ${response.statusCode}`);
  }

  return response;
}

function parseLevels(body) {
  if (!body || !Array.isArray(body.items)) {
    throw new Error('top_100 응답 형식이 올바르지 않습니다.');
  }

  return body.items.map((item) => {
    if (!item || !Number.isInteger(item.level) || item.level < 0 || item.level > 30) {
      throw new Error('top_100 티어 값이 올바르지 않습니다.');
    }

    return item.level;
  });
}

function parseTier(body) {
  if (!body || !Number.isInteger(body.tier) || body.tier < 0 || body.tier > 30) {
    throw new Error('user/show 티어 값이 올바르지 않습니다.');
  }

  return body.tier;
}
