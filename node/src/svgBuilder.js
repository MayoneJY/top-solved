import { generateSvgGradient, getTierByLevel } from './colors.js';
import { generateTierSvg } from './tierSvg.js';

const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ruby'];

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

  let svgHeader = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
        viewBox="0 0 ${viewboxWidth} 170" 
        width="${viewboxWidth}px" 
        height="170px"
        preserveAspectRatio="xMidYTop meet"
        style="border-radius: 14px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
        <style type="text/css">
        <![CDATA[
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@600&display=swap');
            text {
            font-family: 'Inter', sans-serif;
            font-size: 24px;
            font-weight: 600;
            fill: white;
            text-rendering: geometricPrecision;
            }
        ]]>
        </style>
        `;

  svgHeader += generateSvgGradient(gradientTier);
  svgHeader += `
        
        <!-- 배경 -->
        <rect width="100%" height="100%" fill="url(#bgGradient)"/>
        
        <!-- 장식용 패턴 -->
        <circle cx="50" cy="50" r="80" fill="rgba(255,255,255,0.05)" opacity="0.6"/>
        <circle cx="${viewboxWidth - 50}" cy="${viewboxHeight - 50}" r="60" fill="rgba(255,255,255,0.05)" opacity="0.4"/>
        <style type="text/css">
            .tier-icon {
                opacity: 0;
                transform-origin: center;
                animation: magicalAppear 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards;
                filter: url(#softShadow);
                cursor: pointer;
            }
            
            .tier-icon:hover {
                transform: scale(1.15);
                filter: url(#iconGlow) url(#softShadow);
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }

            .tier_level {
                opacity: 0.4;
            }
            
            .sparkle {
                opacity: 0;
                animation: sparkleAnim 2s ease-in-out infinite;
            }
            
            @keyframes magicalAppear {
                0% { 
                    opacity: 0; 
                    transform: scale(0.5) translateY(20px);
                }
                60% {
                    transform: scale(1.05) translateY(-5px);
                }
                100% { 
                    opacity: 1; 
                    transform: scale(1) translateY(0);
                }
            }
            
            @keyframes bounce {
                0%, 20%, 50%, 80%, 100% {
                    transform: scale(1.2) translateY(0);
                }
                40% {
                    transform: scale(1.25) translateY(-8px);
                }
                60% {
                    transform: scale(1.25) translateY(-4px);
                }
            }
            
            @keyframes sparkleAnim {
                0%, 100% { opacity: 0; transform: scale(0.8); }
                50% { opacity: 0.8; transform: scale(1.2); }
            }
            
            @keyframes float {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-10px); }
            }
        </style>`;

  let svgBody = `
            <text transform="translate(30 14)" style="font-family: 'Inter'; font-size: 14px;" fill="#fff" dominant-baseline="Hanging" text-anchor="start">${escapedBojId}</text>
            
            <text transform="translate(${viewboxWidth - 30} 14)" style="font-family: 'Inter'; font-size: 14px;" fill="#fff" dominant-baseline="Hanging" text-anchor="end">${escapeXml(getTierName(safeTier))}</text>
            `;

  for (let i = 0; i < 5; i += 1) {
    const x = i * viewboxWidth / 5 + viewboxWidth / 10;
    const y = 30 + (i % 2) * 340;
    const delay = i * 0.5;
    svgBody += `

            <circle cx="${x}" cy="${y}" r="3" fill="url(#sparkle)" 
                    class="sparkle" style="animation-delay: ${delay}s"/>`;
  }

  for (let idx = 0; idx < safeLevels.length; idx += 1) {
    if (idx >= rowCount * 4) {
      break;
    }

    svgBody += buildIconSlot(idx, iconsPerRow, padding, cellSize, gap);
    const col = idx % iconsPerRow;
    const row = Math.floor(idx / iconsPerRow);
    const x = padding + col * (cellSize + gap) + 20;
    const y = padding + row * (cellSize + gap) + 30;
    const delay = Number((0.1 + idx * 0.05).toFixed(2));

    svgBody += generateTierSvg(safeLevels[idx], { x, y, delay, width: cellSize, height: cellSize });
  }

  for (let i = safeLevels.length; i < 4 * rowCount; i += 1) {
    if (i >= rowCount * 4) {
      break;
    }

    svgBody += buildIconSlot(i, iconsPerRow, padding, cellSize, gap);
  }

  svgBody += `
        <!-- 떠다니는 장식 -->
        <circle cx="30" cy="200" r="4" fill="rgba(255,255,255,0.3)" 
                style="animation: float 3s ease-in-out infinite;"/>
        <circle cx="${viewboxWidth - 30}" cy="150" r="3" fill="rgba(255,255,255,0.4)" 
                style="animation: float 4s ease-in-out infinite 1s;"/>
        <circle cx="${viewboxWidth / 2}" cy="380" r="2" fill="rgba(255,255,255,0.5)" 
                style="animation: float 2.5s ease-in-out infinite 0.5s;"/>`;

  return `${svgHeader}${svgBody}</svg>`;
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

function buildIconSlot(index, iconsPerRow, padding, cellSize, gap) {
  const col = index % iconsPerRow;
  const row = Math.floor(index / iconsPerRow);
  const x = padding + col * (cellSize + gap) + 20;
  const y = padding + row * (cellSize + gap) + 30;
  const delay = Number((0.1 + index * 0.05).toFixed(2));
  const bgColors = ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.08)'];
  const bgColor = bgColors[index % 3];

  return `
            <!-- 아이콘 배경 원 -->
            <circle cx="${x + cellSize / 2}" cy="${y + cellSize / 2 - 2}" r="${cellSize / 2 + 3}" 
                    fill="${bgColor}" opacity="0" 
                    style="animation: magicalAppear 0.6s ease-out ${delay}s forwards;"/>`;
}

function isValidTierLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 31;
}

function isValidProblemLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 30;
}
