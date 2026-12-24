import { generateSvgGradient, getTierByLevel } from './colors.js';
import { generateTierSymbol, generateTierUse } from './tierSvg.js';

const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ruby'];
const CARD_STYLE = "text{font-family:Inter,'Noto Sans KR',Arial,sans-serif;font-size:24px;font-weight:600;fill:#fff;text-rendering:geometricPrecision}.l{font-size:14px}.t{font-family:NotoSansKR-Black,'Noto Sans KR',Arial,sans-serif;font-size:60px;font-weight:800}";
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
  svg += generateSvgGradient(gradientTier, tierDefs);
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

    svg += buildIconSlot(x, y, cellSize, idx);
    svg += generateTierUse(safeLevels[idx], { x, y: y - 2, width: cellSize, height: cellSize });
  }

  for (let idx = totalIcons; idx < maxIcons; idx += 1) {
    const col = idx % iconsPerRow;
    const row = Math.floor(idx / iconsPerRow);
    const x = padding + col * (cellSize + gap) + 20;
    const y = padding + row * (cellSize + gap) + 30;

    svg += buildIconSlot(x, y, cellSize, idx);
  }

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
