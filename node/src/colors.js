const TIERS = {
  bronze: {
    range: [1, 5],
    color: '#ad5600',
    name: 'Bronze'
  },
  silver: {
    range: [6, 10],
    color: '#435f7a',
    name: 'Silver'
  },
  gold: {
    range: [11, 15],
    color: '#ec9a00',
    name: 'Gold'
  },
  platinum: {
    range: [16, 20],
    color: '#27e2a4',
    name: 'Platinum'
  },
  diamond: {
    range: [21, 25],
    color: '#00b4fc',
    name: 'Diamond'
  },
  ruby: {
    range: [26, 30],
    color: '#ff0062',
    name: 'Ruby'
  },
  master: {
    range: [31, 31],
    color: '#B491FF',
    name: 'Master'
  }
};

export function getTierByName(tierName) {
  if (!tierName) {
    return null;
  }

  const key = String(tierName).toLowerCase();
  const tier = TIERS[key];

  if (!tier) {
    return null;
  }

  return {
    tier: key,
    ...tier
  };
}

export function getTierByLevel(level) {
  if (!Number.isInteger(level) || level < 0 || level > 31) {
    return null;
  }

  for (const [tierName, tierInfo] of Object.entries(TIERS)) {
    const [minLevel, maxLevel] = tierInfo.range;

    if (minLevel <= level && level <= maxLevel) {
      return {
        tier: tierName,
        level,
        ...tierInfo
      };
    }
  }

  return null;
}

export function generateSvgGradient(tierName) {
  const tierInfo = tierName && tierName !== 'default' ? getTierByName(tierName) : null;
  const color = tierInfo?.color;
  const tier = tierInfo?.tier;

  let result = `<defs>
        <radialGradient id="sparkle" cx="50%" cy="50%" r="50%"> 
            <stop offset="0%" style="stop-color:rgba(255,255,255,0.8);stop-opacity:1" /> 
            <stop offset="100%" style="stop-color:rgba(255,255,255,0);stop-opacity:0" /> 
        </radialGradient> 
        <!-- 아이콘 테두리 효과 --> 
        <filter id="iconGlow" x="-50%" y="-50%" width="200%" height="200%"> 
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/> 
            <feMerge> 
            <feMergeNode in="coloredBlur"/> 
            <feMergeNode in="SourceGraphic"/> 
        </feMerge> 
        </filter> 
        <!-- 부드러운 그림자 --> 
        <filter id="softShadow" x="-50%" y="-50%" width="200%" height="200%"> 
            <feDropShadow dx="3" dy="3" stdDeviation="2" flood-opacity="0.3"/> 
        </filter> `;

  if (tier === 'bronze') {
    result += `
            <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="50%" style="stop-color:#d4691a;stop-opacity:1" />
                <stop offset="100%" style="stop-color:${color};stop-opacity:1" />
            </linearGradient>`;
  } else if (tier === 'silver') {
    result += `
            <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#5a7a9a;stop-opacity:1" />
                <stop offset="50%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="100%" style="stop-color:#6b8db5;stop-opacity:1" />
            </linearGradient>`;
  } else if (tier === 'gold') {
    result += `
            <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#ffb000;stop-opacity:1" />
                <stop offset="25%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="75%" style="stop-color:#ffd700;stop-opacity:1" />
                <stop offset="100%" style="stop-color:${color};stop-opacity:1" />
            </linearGradient>`;
  } else if (tier === 'platinum') {
    result += `
            <radialGradient id="bgGradient" cx="50%" cy="50%" r="70%">
                <stop offset="0%" style="stop-color:#40e8b0;stop-opacity:1" />
                <stop offset="50%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="100%" style="stop-color:#1ad4a0;stop-opacity:1" />
            </radialGradient>`;
  } else if (tier === 'diamond') {
    result += `
            <radialGradient id="bgGradient" cx="50%" cy="50%" r="80%">
                <stop offset="0%" style="stop-color:#66c2ff;stop-opacity:1" />
                <stop offset="30%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="70%" style="stop-color:#0099e6;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#004d80;stop-opacity:1" />
            </radialGradient>`;
  } else if (tier === 'ruby') {
    result += `
            <radialGradient id="bgGradient" cx="50%" cy="50%" r="60%">
                <stop offset="0%" style="stop-color:#ff3380;stop-opacity:1" />
                <stop offset="25%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="50%" style="stop-color:#ff0040;stop-opacity:1" />
                <stop offset="75%" style="stop-color:#cc0050;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#990040;stop-opacity:1" />
            </radialGradient>`;
  } else if (tier === 'master') {
    result += `
            <radialGradient id="bgGradient" cx="50%" cy="50%" r="70%">
                <stop offset="0%" style="stop-color:#e4d7ff;stop-opacity:1" />
                <stop offset="50%" style="stop-color:${color};stop-opacity:1" />
                <stop offset="100%" style="stop-color:#7a5ad6;stop-opacity:1" />
            </radialGradient>`;
  } else {
    result += `
            <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%"> 
                <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" /> 
                <stop offset="50%" style="stop-color:#764ba2;stop-opacity:1" /> 
                <stop offset="100%" style="stop-color:#f093fb;stop-opacity:1" /> 
            </linearGradient>`;
  }

  result += '</defs>';

  return result;
}
