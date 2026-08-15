export function generateTierSvg(tier, { x = 0, y = 0, delay = 0, width = 40, height = 40 } = {}) {
  if (!Number.isInteger(tier) || tier < 0 || tier > 30) {
    throw new RangeError('티어는 0부터 30 사이여야 합니다.');
  }

  const color = getTierColor(tier);
  const label = tier === 0 ? '?' : 6 - (((tier - 1) % 5) + 1);

  return `<g style="animation-delay: ${delay}s" class="tier-icon"><svg xmlns="http://www.w3.org/2000/svg" x="${x}" y="${y - 2}" width="${width}" height="${height}" viewBox="0 0 100 100">
        <style>
            .g-text { font-family: NotoSansKR-Black, Noto Sans KR, Arial, sans-serif; font-size: 60px; font-weight: 800; fill: white; }
        </style>
        <polygon 
            points="12,0 88,0 88,80 50,100 12,80"
            fill="${color}"
        />
        <polygon 
            points="12,62 50,82 88,62 88,70 50,90 12,70"
            fill="white"
        />
        <text class="g-text" x="49%" y="42%" dominant-baseline="middle" text-anchor="middle">${label}</text>
        </svg></g>
    `;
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
