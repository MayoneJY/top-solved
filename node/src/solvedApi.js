import { gotScraping } from 'got-scraping';

const SOLVED_API_BASE_URL = 'https://solved.ac/api/v4';
const REQUEST_TIMEOUT_MS = 4000;
const MIN_PROBLEM_LEVEL = 0;
const MAX_PROBLEM_LEVEL = 30;
const MAX_USER_TIER = 31;

export function readSolvedCredentials(env = process.env) {
  const clientId = typeof env.SOLVEDAC_CLIENT_ID === 'string' ? env.SOLVEDAC_CLIENT_ID.trim() : '';
  const clientSecret = typeof env.SOLVEDAC_CLIENT_SECRET === 'string' ? env.SOLVEDAC_CLIENT_SECRET.trim() : '';

  if (!clientId || !clientSecret) {
    return null;
  }

  return {
    clientId,
    clientSecret
  };
}

export async function fetchSolvedUser(
  handle,
  httpClient = gotScraping,
  credentials = readSolvedCredentials()
) {
  const normalizedCredentials = normalizeCredentials(credentials);

  if (!normalizedCredentials) {
    console.error('solved.ac API 자격 증명이 없습니다. SOLVEDAC_CLIENT_ID와 SOLVEDAC_CLIENT_SECRET 환경변수를 설정하세요.');

    return {
      ok: false,
      levels: [],
      tier: 0
    };
  }

  const encodedHandle = encodeURIComponent(String(handle ?? '').trim());

  if (!encodedHandle) {
    console.error('solved.ac 조회 실패: handle이 비어 있습니다.');

    return {
      ok: false,
      levels: [],
      tier: 0
    };
  }

  const topProblemsUrl = new URL(`${SOLVED_API_BASE_URL}/users/${encodedHandle}/top-problems`);
  const userUrl = new URL(`${SOLVED_API_BASE_URL}/users/${encodedHandle}`);
  const headers = {
    'x-client-id': normalizedCredentials.clientId,
    'x-client-secret': normalizedCredentials.clientSecret
  };

  try {
    const [topProblems, user] = await Promise.all([
      requestJson(topProblemsUrl, httpClient, headers),
      requestJson(userUrl, httpClient, headers)
    ]);

    const levels = parseLevels(topProblems.body);
    const tier = parseTier(user.body);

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

function normalizeCredentials(credentials) {
  if (!credentials) {
    return null;
  }

  const clientId = typeof credentials.clientId === 'string' ? credentials.clientId.trim() : '';
  const clientSecret = typeof credentials.clientSecret === 'string' ? credentials.clientSecret.trim() : '';

  if (!clientId || !clientSecret) {
    return null;
  }

  return {
    clientId,
    clientSecret
  };
}

async function requestJson(url, httpClient, headers) {
  const response = await httpClient(url, {
    responseType: 'json',
    throwHttpErrors: false,
    headers,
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
  if (!body || !Array.isArray(body.problems)) {
    throw new Error('top-problems 응답 형식이 올바르지 않습니다.');
  }

  return body.problems.map((problem) => {
    if (!problem || !Number.isInteger(problem.level) || problem.level < MIN_PROBLEM_LEVEL || problem.level > MAX_PROBLEM_LEVEL) {
      throw new Error('top-problems 티어 값이 올바르지 않습니다.');
    }

    return problem.level;
  });
}

function parseTier(body) {
  if (!body || typeof body !== 'object' || !Object.prototype.hasOwnProperty.call(body, 'tier')) {
    throw new Error('users 응답 형식이 올바르지 않습니다.');
  }

  const tier = body.tier === null ? 0 : body.tier;

  if (!Number.isInteger(tier) || tier < 0 || tier > MAX_USER_TIER) {
    throw new Error('users 티어 값이 올바르지 않습니다.');
  }

  return tier;
}
