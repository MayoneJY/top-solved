const TIER_TEXT_STYLE = 'font-family:NotoSansKR-Black,Noto Sans KR,Arial,sans-serif;font-size:60px;font-weight:800;fill:#fff';
const SHIELD_POINTS = '12,0 88,0 88,80 50,100 12,80';
const RIBBON_POINTS = '12,62 50,82 88,62 88,70 50,90 12,70';

export function generateTierSvg(tier, { x = 0, y = 0, width = 40, height = 40 } = {}) {
  validateTier(tier);

  const scale = Math.min(width, height) / 100;
  const offsetX = x + (width - 100 * scale) / 2;
  const offsetY = y - 2 + (height - 100 * scale) / 2;
  const transform = `translate(${formatNumber(offsetX)} ${formatNumber(offsetY)}) scale(${formatNumber(scale)})`;

  return `<g transform="${transform}">${renderTierShapes(tier, true)}</g>`;
}

export function generateTierSymbol(tier) {
  validateTier(tier);

  return `<symbol id="t${tier}" viewBox="0 0 100 100">${renderTierShapes(tier, false)}</symbol>`;
}

export function generateTierUse(tier, { x = 0, y = 0, width = 40, height = 40 } = {}) {
  validateTier(tier);

  return `<use href="#t${tier}" x="${formatNumber(x)}" y="${formatNumber(y)}" width="${formatNumber(width)}" height="${formatNumber(height)}"/>`;
}

function renderTierShapes(tier, inlineTextStyle) {
  const color = getTierColor(tier);
  const label = tier === 0 ? '?' : 6 - (((tier - 1) % 5) + 1);
  const textAttributes = inlineTextStyle ? `style="${TIER_TEXT_STYLE}"` : 'class="t"';

  return `<polygon points="${SHIELD_POINTS}" transform="translate(2 2)" fill="rgba(0,0,0,0.22)"/>` +
    `<polygon points="${SHIELD_POINTS}" fill="${color}"/>` +
    `<polygon points="${RIBBON_POINTS}" fill="#fff"/>` +
    `<text ${textAttributes} x="49" y="42" dominant-baseline="middle" text-anchor="middle">${label}</text>`;
}

function validateTier(tier) {
  if (!Number.isInteger(tier) || tier < 0 || tier > 30) {
    throw new RangeError('티어는 0부터 30 사이여야 합니다.');
  }
}

function formatNumber(value) {
  return Number(Number(value).toFixed(4)).toString();
}

function getTierColor(tier) {
  if (tier === 0) {
    return '#2d2d2d';
  }
  if (tier <= 5) {
    return '#ad5600';
  }
  if (tier <= 10) {
    return '#435f7a';
  }
  if (tier <= 15) {
    return '#ec9a00';
  }
  if (tier <= 20) {
    return '#27e2a4';
  }
  if (tier <= 25) {
    return '#00b4fc';
  }

  return '#ff0062';
}
