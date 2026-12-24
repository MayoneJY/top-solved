import { generateSvgGradient, getTierByLevel } from './colors.js';
import { generateTierSymbol, generateTierUse } from './tierSvg.js';

const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ruby'];
const CARD_STYLE = "text{font-family:Inter,'Noto Sans KR',Arial,sans-serif;font-size:24px;font-weight:600;fill:#fff;text-rendering:geometricPrecision}.l{font-size:14px}.t{font-family:NotoSansKR-Black,'Noto Sans KR',Arial,sans-serif;font-size:60px;font-weight:800}.i{transform-box:fill-box;transform-origin:center;animation:magicalAppear .55s ease-out both}.sp{opacity:0;transform-box:fill-box;transform-origin:center;animation:sparkleAnim 2.5s ease-in-out infinite}@keyframes magicalAppear{0%{opacity:0;transform:scale(.55) translateY(8px)}65%{opacity:1;transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}@keyframes sparkleAnim{0%,100%{opacity:0;transform:scale(.6)}50%{opacity:.8;transform:scale(1.2)}}@media (prefers-reduced-motion:reduce){.i{opacity:1;animation:none}.sp{animation:none}}";
const SPARKLE_DEF = '<radialGradient id="sparkle"><stop offset="0%" stop-color="#fff" stop-opacity=".9"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>';
const SPARKLES = [
  { xRatio: 0.08, cy: 120, r: 3, delay: 0 },
  { xRatio: 0.29, cy: 44, r: 2.5, delay: 0.5 },
  { xRatio: 0.5, cy: 136, r: 3.5, delay: 1 },
  { xRatio: 0.71, cy: 58, r: 2.5, delay: 1.5 },
  { xRatio: 0.92, cy: 112, r: 3, delay: 2 }
];
const SLOT_COLORS = ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.08)'];

export function buildSvgFromTiers(levels, bojId, {
  bojTier = 0,
  cellSize = 45,
  gap = 12,
  rowCount = 25,
  baseColor = 'default'
} = {}) {
  const safeLevels = Array.isArray(levels) ? levels.filter(isValidProblemLevel) : [];
  const safeTier = isValidTierLevel(bojTier) ? bojTier : 0;
  const escapedBojId = escapeXml(bojId);
  const totalIcons = safeLevels.length;
  const padding = 10;
  const fixedHeight = 170;
  const iconsPerRow = rowCount;
  const actualRows = Math.ceil(totalIcons / iconsPerRow);
  const viewboxWidth = iconsPerRow * cellSize + (iconsPerRow - 1) * gap + padding * 2 + 40;
  const viewboxHeight = Math.max(
    fixedHeight,
    actualRows * cellSize + (actualRows - 1) * gap + padding * 2
  );
  const autoTier = getTierByLevel(safeTier)?.tier;
  const gradientTier = baseColor || autoTier || 'default';

  const maxIcons = rowCount * 4;
  const renderedLevels = safeLevels.slice(0, maxIcons);
  const usedTiers = [...new Set(renderedLevels)].sort((a, b) => a - b);
  const tierDefs = usedTiers.map(generateTierSymbol).join('');

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewboxWidth} 170" width="${viewboxWidth}px" height="170px" preserveAspectRatio="xMidYTop meet" style="border-radius: 14px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">`;
  svg += `<style>${CARD_STYLE}</style>`;
  svg += generateSvgGradient(gradientTier, `${SPARKLE_DEF}${tierDefs}`);
  svg += '<rect width="100%" height="100%" fill="url(#bgGradient)"/>';
  svg += '<circle cx="50" cy="50" r="80" fill="rgba(255,255,255,0.05)" opacity="0.6"/>';
  svg += `<circle cx="${viewboxWidth - 50}" cy="${viewboxHeight - 50}" r="60" fill="rgba(255,255,255,0.05)" opacity="0.4"/>`;
  svg += `<text class="l" transform="translate(30 14)" dominant-baseline="Hanging" text-anchor="start">${escapedBojId}</text>`;
  svg += `<text class="l" transform="translate(${viewboxWidth - 30} 14)" dominant-baseline="Hanging" text-anchor="end">${escapeXml(getTierName(safeTier))}</text>`;

  for (let idx = 0; idx < totalIcons && idx < maxIcons; idx += 1) {
    const col = idx % iconsPerRow;
    const row = Math.floor(idx / iconsPerRow);
    const x = padding + col * (cellSize + gap) + 20;
    const y = padding + row * (cellSize + gap) + 30;

    svg += `<g class="i" style="animation-delay:${appearDelay(idx)}s">${buildIconSlot(x, y, cellSize, idx)}${generateTierUse(safeLevels[idx], { x, y: y - 2, width: cellSize, height: cellSize })}</g>`;
  }

  for (let idx = totalIcons; idx < maxIcons; idx += 1) {
    const col = idx % iconsPerRow;
    const row = Math.floor(idx / iconsPerRow);
    const x = padding + col * (cellSize + gap) + 20;
    const y = padding + row * (cellSize + gap) + 30;

    svg += `<g class="i" style="animation-delay:${appearDelay(idx)}s">${buildIconSlot(x, y, cellSize, idx)}</g>`;
  }

  svg += buildSparkles(viewboxWidth);

  return `${svg}</svg>`;
}

export function getTierName(level) {
  if (!isValidTierLevel(level)) {
    return 'unrank';
  }

  if (level === 0) {
    return 'unrank';
  }

  if (level === 31) {
    return 'Master';
  }

  const groupIndex = Math.floor((level - 1) / 5);
  const rankInGroup = 6 - (((level - 1) % 5) + 1);

  return `${TIER_NAMES[groupIndex]} ${rankInGroup}`;
}

export function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return char;
    }
  });
}

function appearDelay(index) {
  return Number((0.02 + index * 0.025).toFixed(3));
}

function buildSparkles(viewboxWidth) {
  return SPARKLES.map(({ xRatio, cy, r, delay }) => {
    const cx = Number((viewboxWidth * xRatio).toFixed(1));
    return `<circle class="sp" cx="${cx}" cy="${cy}" r="${r}" fill="url(#sparkle)" style="animation-delay:${delay}s"/>`;
  }).join('');
}

function buildIconSlot(x, y, cellSize, index) {
  const bgColor = SLOT_COLORS[index % SLOT_COLORS.length];

  return `<circle cx="${x + cellSize / 2}" cy="${y + cellSize / 2 - 2}" r="${cellSize / 2 + 3}" fill="${bgColor}"/>`;
}

function isValidTierLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 31;
}

function isValidProblemLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 30;
}
