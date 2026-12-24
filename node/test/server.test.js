import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchSolvedUser, readSolvedCredentials } from '../src/solvedApi.js';
import { handleBojRequest, parseBojQuery } from '../src/server.js';
import { buildSvgFromTiers, escapeXml, getTierName } from '../src/svgBuilder.js';

const TEST_CREDENTIALS = {
  clientId: 'test-client-id',
  clientSecret: 'test-client-secret'
};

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

test('v4 티어 31(Master)은 예외 없이 Master로 표시한다', () => {
  const svg = buildSvgFromTiers([30], 'mayone6063', {
    bojTier: 31,
    cellSize: 20,
    gap: 12,
    rowCount: 25,
    baseColor: null
  });

  assert.equal(getTierName(31), 'Master');
  assert.match(svg, /Master/);
  assert.match(svg, /#B491FF/i);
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

test('readSolvedCredentials는 공백/누락을 null로, 값은 trim해서 반환한다', () => {
  assert.equal(readSolvedCredentials({}), null);
  assert.equal(readSolvedCredentials({ SOLVEDAC_CLIENT_ID: 'id', SOLVEDAC_CLIENT_SECRET: '   ' }), null);
  assert.equal(readSolvedCredentials({ SOLVEDAC_CLIENT_ID: '  ', SOLVEDAC_CLIENT_SECRET: 'secret' }), null);
  assert.deepEqual(
    readSolvedCredentials({ SOLVEDAC_CLIENT_ID: '  id  ', SOLVEDAC_CLIENT_SECRET: '  secret  ' }),
    { clientId: 'id', clientSecret: 'secret' }
  );
});

test('fetchSolvedUser는 v4 users 경로를 병렬로 호출하고 자격 증명 헤더와 JSON 옵션을 보낸다', async () => {
  const calls = [];
  const resolvers = [];
  const httpClient = (url, options) => new Promise((resolve) => {
    calls.push({ url, options });
    resolvers.push(resolve);
  });

  const resultPromise = fetchSolvedUser('  abc def  ', httpClient, TEST_CREDENTIALS);
  await Promise.resolve();

  assert.equal(calls.length, 2);
  assert.deepEqual(
    calls.map((call) => call.url.origin).sort(),
    ['https://solved.ac', 'https://solved.ac']
  );
  assert.deepEqual(
    calls.map((call) => call.url.pathname).sort(),
    ['/api/v4/users/abc%20def', '/api/v4/users/abc%20def/top-problems']
  );

  for (const call of calls) {
    assert.equal(call.url.search, '');
    assert.equal(call.options.responseType, 'json');
    assert.equal(call.options.throwHttpErrors, false);
    assert.deepEqual(call.options.headers, {
      'x-client-id': 'test-client-id',
      'x-client-secret': 'test-client-secret'
    });
    assert.deepEqual(call.options.timeout, { request: 4000 });
    assert.deepEqual(call.options.retry, { limit: 0 });
  }

  const topProblemsIndex = calls.findIndex((call) => call.url.pathname.endsWith('/top-problems'));
  const userIndex = calls.findIndex((call) => call.url.pathname === '/api/v4/users/abc%20def');

  resolvers[topProblemsIndex]({
    statusCode: 200,
    body: { problems: [{ level: 30 }, { level: 6 }, { level: 1 }] }
  });
  resolvers[userIndex]({ statusCode: 200, body: { handle: 'abc def', tier: 16 } });

  assert.deepEqual(await resultPromise, {
    ok: true,
    levels: [30, 6, 1],
    tier: 16
  });
});

test('fetchSolvedUser는 tier가 null이면 0으로 변환한다', async () => {
  const httpClient = async (url) => {
    if (url.pathname.endsWith('/top-problems')) {
      return { statusCode: 200, body: { problems: [{ level: 5 }] } };
    }

    return { statusCode: 200, body: { tier: null } };
  };

  assert.deepEqual(await fetchSolvedUser('mayone6063', httpClient, TEST_CREDENTIALS), {
    ok: true,
    levels: [5],
    tier: 0
  });
});

test('fetchSolvedUser는 v4 티어 31(Master)을 그대로 반환한다', async () => {
  const httpClient = async (url) => {
    if (url.pathname.endsWith('/top-problems')) {
      return { statusCode: 200, body: { problems: [{ level: 30 }] } };
    }

    return { statusCode: 200, body: { tier: 31 } };
  };

  assert.deepEqual(await fetchSolvedUser('mayone6063', httpClient, TEST_CREDENTIALS), {
    ok: true,
    levels: [30],
    tier: 31
  });
});

test('자격 증명이 없으면 요청하지 않고 ok:false를 반환한다', async () => {
  const cases = [
    { name: 'null', credentials: null },
    { name: '빈 객체', credentials: {} },
    { name: '공백 비밀 값', credentials: { clientId: 'id', clientSecret: '   ' } },
    { name: '공백 아이디', credentials: { clientId: '  ', clientSecret: 'secret' } }
  ];

  await withSuppressedConsoleError(async () => {
    for (const testCase of cases) {
      let called = 0;
      const httpClient = async () => {
        called += 1;
        return { statusCode: 200, body: {} };
      };

      const result = await fetchSolvedUser('mayone6063', httpClient, testCase.credentials);

      assert.equal(called, 0, testCase.name);
      assert.deepEqual(result, { ok: false, levels: [], tier: 0 }, testCase.name);
    }
  });
});

test('환경변수에 자격 증명이 없으면 기본 경로도 요청하지 않고 ok:false를 반환한다', async () => {
  const originalClientId = process.env.SOLVEDAC_CLIENT_ID;
  const originalClientSecret = process.env.SOLVEDAC_CLIENT_SECRET;
  delete process.env.SOLVEDAC_CLIENT_ID;
  delete process.env.SOLVEDAC_CLIENT_SECRET;

  try {
    await withSuppressedConsoleError(async () => {
      let called = 0;
      const result = await fetchSolvedUser('mayone6063', async () => {
        called += 1;
        return { statusCode: 200, body: {} };
      });

      assert.equal(called, 0);
      assert.deepEqual(result, { ok: false, levels: [], tier: 0 });
    });
  } finally {
    if (originalClientId !== undefined) {
      process.env.SOLVEDAC_CLIENT_ID = originalClientId;
    }
    if (originalClientSecret !== undefined) {
      process.env.SOLVEDAC_CLIENT_SECRET = originalClientSecret;
    }
  }
});

test('fetchSolvedUser는 외부 호출 실패와 응답 형식 오류를 ok:false로 닫는다', async () => {
  const cases = [
    {
      name: 'top-problems non-200',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 404, body: {} };
        }

        return { statusCode: 200, body: { tier: 16 } };
      }
    },
    {
      name: 'users non-200',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { problems: [{ level: 1 }] } };
        }

        return { statusCode: 401, body: { error: { code: 'INVALID_CLIENT', message: 'bad client' } } };
      }
    },
    {
      name: '네트워크 예외',
      httpClient: async () => {
        throw new Error('네트워크 실패');
      }
    },
    {
      name: 'top-problems 형식 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { items: [{ level: 1 }] } };
        }

        return { statusCode: 200, body: { tier: 16 } };
      }
    },
    {
      name: 'top-problems 레벨 범위 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { problems: [{ level: 31 }] } };
        }

        return { statusCode: 200, body: { tier: 16 } };
      }
    },
    {
      name: 'users 형식 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { problems: [{ level: 1 }] } };
        }

        return { statusCode: 200, body: { tier: 'diamond' } };
      }
    },
    {
      name: 'users tier 누락',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { problems: [{ level: 1 }] } };
        }

        return { statusCode: 200, body: { handle: 'mayone6063' } };
      }
    },
    {
      name: 'users 티어 범위 오류',
      httpClient: async (url) => {
        if (url.pathname.endsWith('/top-problems')) {
          return { statusCode: 200, body: { problems: [{ level: 1 }] } };
        }

        return { statusCode: 200, body: { tier: 32 } };
      }
    }
  ];

  await withSuppressedConsoleError(async () => {
    for (const testCase of cases) {
      const result = await fetchSolvedUser('mayone6063', testCase.httpClient, TEST_CREDENTIALS);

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
