import dotenv from 'dotenv';
import http from 'node:http';
import { buildSvgFromTiers } from './svgBuilder.js';
import { fetchSolvedUser } from './solvedApi.js';

const DEFAULT_PORT = 8000;
const SVG_HEADERS = {
  'Content-Type': 'image/svg+xml',
  'Cache-Control': 'no-cache'
};

export async function handleBojRequest(query, fetchUser = fetchSolvedUser) {
  const parsed = parseBojQuery(query);

  if (!parsed.ok) {
    return textResponse(400, parsed.message);
  }

  const { handle, row, baseColor } = parsed;
  const solvedUser = await fetchUser(handle);

  if (!solvedUser.ok) {
    return svgResponse(buildSvgFromTiers([], 'Unknown', {
      bojTier: 0,
      cellSize: 20,
      gap: 12,
      rowCount: row,
      baseColor
    }));
  }

  return svgResponse(buildSvgFromTiers(solvedUser.levels, handle, {
    bojTier: solvedUser.tier,
    cellSize: 20,
    gap: 12,
    rowCount: row,
    baseColor
  }));
}

export function createServer({ fetchUser = fetchSolvedUser } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method !== 'GET' || url.pathname !== '/api/boj') {
      writeResponse(res, textResponse(404, 'Not Found'));
      return;
    }

    try {
      const response = await handleBojRequest(url.searchParams, fetchUser);
      writeResponse(res, response);
    } catch (error) {
      console.error(`요청 처리 실패: ${error.message}`);
      writeResponse(res, svgResponse(buildSvgFromTiers([], 'Unknown', {
        bojTier: 0,
        cellSize: 20,
        gap: 12,
        rowCount: 25,
        baseColor: 'default'
      })));
    }
  });
}

export function parseBojQuery(searchParams) {
  const handle = searchParams.get('handle');
  const rowParam = searchParams.get('row');
  const baseColorParam = searchParams.get('base_color');

  if (!handle || handle.trim() === '') {
    return {
      ok: false,
      message: 'handle은 필수입니다.'
    };
  }

  if (!rowParam || !/^-?\d+$/.test(rowParam)) {
    return {
      ok: false,
      message: 'row는 정수여야 합니다.'
    };
  }

  let row = Number.parseInt(rowParam, 10);

  if (row > 25) {
    row = 25;
  } else if (row < 1) {
    row = 1;
  }

  return {
    ok: true,
    handle,
    row,
    baseColor: baseColorParam === 'auto' ? null : baseColorParam
  };
}

function svgResponse(body) {
  return {
    statusCode: 200,
    headers: SVG_HEADERS,
    body
  };
}

function textResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache'
    },
    body
  };
}

function writeResponse(res, response) {
  res.writeHead(response.statusCode, response.headers);
  res.end(response.body);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  dotenv.config({ path: new URL("../.env", import.meta.url) });
  const port = Number.parseInt(process.env.PORT || `${DEFAULT_PORT}`, 10);
  const server = createServer();

  server.listen(port, () => {
    console.log(`서버가 ${port}번 포트에서 실행 중입니다.`);
  });
}
