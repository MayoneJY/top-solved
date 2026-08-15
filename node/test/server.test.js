import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchSolvedUser } from '../src/solvedApi.js';
import { handleBojRequest, parseBojQuery } from '../src/server.js';
import { buildSvgFromTiers, escapeXml, getTierName } from '../src/svgBuilder.js';

test('row는 기존 계약처럼 1부터 25 사이로 보정한다', () => {
  const high = parseBojQuery(new URLSearchParams('handle=mayone6063&row=100&base_color=auto'));
  const low = parseBojQuery(new URLSearchParams('handle=mayone6063&row=-1'));

  assert.equal(high.ok, true);
  assert.equal(high.row, 25);
  assert.equal(high.baseColor, null);
  assert.equal(low.ok, true);
  assert.equal(low.row, 1);
});

test('handle 누락과 정수가 아닌 row는 400 응답 대상으로 분류한다', () => {
  const missingHandle = parseBojQuery(new URLSearchParams('row=10'));
  const invalidRow = parseBojQuery(new URLSearchParams('handle=mayone6063&row=abc'));

  assert.equal(missingHandle.ok, false);
  assert.match(missingHandle.message, /handle/);
  assert.equal(invalidRow.ok, false);
  assert.match(invalidRow.message, /row/);
});

test('SVG 텍스트에 들어가는 값은 XML escape 처리한다', () => {
  const svg = buildSvgFromTiers([1, 6, 11], 'a<&"\'>', {
    bojTier: 11,
    cellSize: 20,
    gap: 12,
    rowCount: 3,
    baseColor: 'default'
  });

  assert.match(svg, /a&lt;&amp;&quot;&apos;&gt;/);
  assert.doesNotMatch(svg, /a<&"'>/);
});

test('티어 0과 실패 SVG는 예외 없이 Unknown과 unrank를 반환한다', () => {
  const svg = buildSvgFromTiers([], 'Unknown', {
    bojTier: 0,
    cellSize: 20,
    gap: 12,
    rowCount: 25,
    baseColor: null
  });

  assert.match(svg, /Unknown/);
  assert.match(svg, /unrank/);
  assert.equal(getTierName(0), 'unrank');
});

test('solved.ac 실패는 500 대신 Unknown SVG 응답으로 닫는다', async () => {
  const response = await handleBojRequest(
    new URLSearchParams('handle=missing&row=25'),
    async () => ({ ok: false, levels: [], tier: 0 })
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Content-Type'], 'image/svg+xml');
  assert.match(response.body, /Unknown/);
  assert.match(response.body, /unrank/);
});

test('escapeXml은 XML 특수문자를 모두 변환한다', () => {
  assert.equal(escapeXml('<>&"\''), '&lt;&gt;&amp;&quot;&apos;');
});

test('fetchSolvedUser는 top_100과 show를 병렬로 JSON 옵션과 함께 호출한다', async () => {
  const calls = [];
  const resolvers = [];
  const httpClient = (url, options) => new Promise((resolve) => {
    calls.push({ url, options });
    resolvers.push(resolve);
  });

  const resultPromise = fetchSolvedUser('abc def', httpClient);
  await Promise.resolve();

  assert.equal(calls.length, 2);
  assert.deepEqual(
    calls.map((call) => call.url.pathname).sort(),
    ['/api/v3/user/show', '/api/v3/user/top_100']
  );

  for (const call of calls) {
    assert.equal(call.url.searchParams.get('handle'), 'abc def');
    assert.equal(call.options.responseType, 'json');
    assert.equal(call.options.throwHttpErrors, false);
    assert.deepEqual(call.options.timeout, { request: 4000 });
    assert.deepEqual(call.options.retry, { limit: 0 });
  }

  const top100Index = calls.findIndex((call) => call.url.pathname.endsWith('/top_100'));
  const showIndex = calls.findIndex((call) => call.url.pathname.endsWith('/show'));

  resolvers[top100Index]({ statusCode: 200, body: { items: [{ level: 1 }, { level: 6 }, { level: 30 }] } });
  resolvers[showIndex]({ statusCode: 200, body: { tier: 16 } });

  assert.deepEqual(await resultPromise, {
    ok: true,
    levels: [1, 6, 30],
    tier: 16
  });
});

test('fetchSolvedUser는 외부 호출 실패와 응답 형식 오류를 ok:false로 닫는다', async () => {
  const cases = [
    {
      name: 'non-200',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top_100')) {
          return { statusCode: 503, body: {} };
        }

        return { statusCode: 200, body: { tier: 16 } };
      }
    },
    {
      name: '네트워크 예외',
      httpClient: async () => {
        throw new Error('네트워크 실패');
      }
    },
    {
      name: 'top_100 형식 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top_100')) {
          return { statusCode: 200, body: { items: [{ level: 31 }] } };
        }

        return { statusCode: 200, body: { tier: 16 } };
      }
    },
    {
      name: 'show 형식 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top_100')) {
          return { statusCode: 200, body: { items: [{ level: 1 }] } };
        }

        return { statusCode: 200, body: { tier: 'diamond' } };
      }
    }
  ];

  await withSuppressedConsoleError(async () => {
    for (const testCase of cases) {
      const result = await fetchSolvedUser('mayone6063', testCase.httpClient);

      assert.deepEqual(result, {
        ok: false,
        levels: [],
        tier: 0
      }, testCase.name);
    }
  });
});

async function withSuppressedConsoleError(callback) {
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    return await callback();
  } finally {
    console.error = originalConsoleError;
  }
}
