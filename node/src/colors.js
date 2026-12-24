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

const BACKGROUND_GRADIENTS = {
  bronze: '<linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ad5600"/><stop offset="50%" stop-color="#d4691a"/><stop offset="100%" stop-color="#ad5600"/></linearGradient>',
  silver: '<linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#5a7a9a"/><stop offset="50%" stop-color="#435f7a"/><stop offset="100%" stop-color="#6b8db5"/></linearGradient>',
  gold: '<linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffb000"/><stop offset="25%" stop-color="#ec9a00"/><stop offset="75%" stop-color="#ffd700"/><stop offset="100%" stop-color="#ec9a00"/></linearGradient>',
  platinum: '<radialGradient id="bgGradient" cx="50%" cy="50%" r="70%"><stop offset="0%" stop-color="#40e8b0"/><stop offset="50%" stop-color="#27e2a4"/><stop offset="100%" stop-color="#1ad4a0"/></radialGradient>',
  diamond: '<radialGradient id="bgGradient" cx="50%" cy="50%" r="80%"><stop offset="0%" stop-color="#66c2ff"/><stop offset="30%" stop-color="#00b4fc"/><stop offset="70%" stop-color="#0099e6"/><stop offset="100%" stop-color="#004d80"/></radialGradient>',
  ruby: '<radialGradient id="bgGradient" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#ff3380"/><stop offset="25%" stop-color="#ff0062"/><stop offset="50%" stop-color="#ff0040"/><stop offset="75%" stop-color="#cc0050"/><stop offset="100%" stop-color="#990040"/></radialGradient>',
  master: '<radialGradient id="bgGradient" cx="50%" cy="50%" r="70%"><stop offset="0%" stop-color="#e4d7ff"/><stop offset="50%" stop-color="#B491FF"/><stop offset="100%" stop-color="#7a5ad6"/></radialGradient>',
  default: '<linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#667eea"/><stop offset="50%" stop-color="#764ba2"/><stop offset="100%" stop-color="#f093fb"/></linearGradient>'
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

export function generateSvgGradient(tierName, extraDefs = '') {
  const tierInfo = tierName && tierName !== 'default' ? getTierByName(tierName) : null;
  const gradient = (tierInfo && BACKGROUND_GRADIENTS[tierInfo.tier]) || BACKGROUND_GRADIENTS.default;

  return `<defs>${gradient}${extraDefs}</defs>`;
}
