import React from 'react';
import { BuildingId, GlyphElement } from '../../types/game';

interface BuildingArtProps {
  buildingId: BuildingId;
  className?: string;
}

export const BuildingIllustration: React.FC<BuildingArtProps> = ({
  buildingId,
  className = 'w-10 h-10',
}) => {
  switch (buildingId) {
    case 'suzuri':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path
            d="M12 36 C12 24, 52 24, 52 36 L50 50 C50 54, 14 54, 14 50 Z"
            fill="#EAE2D3"
            stroke="#161616"
            strokeWidth="2.5"
          />
          <ellipse cx="32" cy="36" rx="14" ry="6" fill="#161616" />
          <path d="M24 35 Q32 38 40 35" stroke="#57534E" strokeWidth="1.5" />
          {/* Brush */}
          <path d="M18 14 L44 40" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M43 39 L49 45 C46 47, 41 44, 43 39 Z" fill="#C81D25" />
        </svg>
      );

    case 'bamboo_forest':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          {/* Stalks */}
          <path d="M20 56 L22 10 M34 56 L33 8 M46 56 L45 14" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
          {/* Nodes */}
          <path d="M18 42 H25 M19 28 H25 M30 38 H37 M30 22 H36 M42 40 H49 M42 26 H48" stroke="#161616" strokeWidth="2" />
          {/* Leaves */}
          <path d="M22 18 Q10 14 8 22 Q16 22 22 18 Z" fill="#161616" />
          <path d="M33 14 Q45 8 48 16 Q39 17 33 14 Z" fill="#161616" />
          <path d="M45 22 Q56 18 58 26 Q50 26 45 22 Z" fill="#3D3A35" />
          <path d="M14 56 H52" stroke="#161616" strokeWidth="2" />
        </svg>
      );

    case 'water_basin':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <ellipse cx="32" cy="40" rx="22" ry="13" fill="#EAE2D3" stroke="#161616" strokeWidth="2.8" />
          <ellipse cx="32" cy="39" rx="16" ry="8.5" fill="#F4EFE6" stroke="#161616" strokeWidth="1.8" />
          <ellipse cx="32" cy="39" rx="9" ry="4.5" stroke="#161616" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="32" cy="39" r="2.2" fill="#161616" />
          {/* Bamboo ladle */}
          <path d="M14 20 L34 32" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
          <rect x="31" y="29" width="8" height="6" rx="1.5" fill="#B47B2B" stroke="#161616" strokeWidth="1.5" />
        </svg>
      );

    case 'monastery_bell':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M12 18 L32 10 L52 18" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 18 V56 M46 18 V56" stroke="#161616" strokeWidth="3" />
          {/* Bell */}
          <path
            d="M25 22 H39 L42 44 H22 Z"
            fill="#161616"
            stroke="#161616"
            strokeWidth="2"
          />
          <circle cx="32" cy="36" r="3" fill="#C81D25" />
          {/* Sound waves */}
          <path d="M13 32 Q10 36 13 40 M51 32 Q54 36 51 40" stroke="#B47B2B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'calligraphy_dojo':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          {/* Curved Japanese Roof */}
          <path d="M6 26 Q32 8 58 26 L52 30 H12 Z" fill="#161616" />
          <rect x="14" y="30" width="36" height="24" fill="#F4EFE6" stroke="#161616" strokeWidth="2.5" />
          {/* Crossed Katanas */}
          <path d="M22 48 L42 34 M42 48 L22 34" stroke="#C81D25" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10 54 H54" stroke="#161616" strokeWidth="3" />
        </svg>
      );

    case 'archery_pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 22 Q32 10 56 22 H8 Z" fill="#161616" />
          <path d="M14 22 V54 M50 22 V54" stroke="#161616" strokeWidth="2.5" />
          {/* Target */}
          <circle cx="40" cy="40" r="10" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <circle cx="40" cy="40" r="5" fill="#C81D25" />
          {/* Bow */}
          <path d="M22 28 Q14 40 22 52" stroke="#161616" strokeWidth="2.5" fill="none" />
          <line x1="22" y1="28" x2="22" y2="52" stroke="#57534E" strokeWidth="1" />
          <path d="M18 40 H39" stroke="#161616" strokeWidth="2" />
        </svg>
      );

    case 'glyph_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          {/* Witch Hat Atelier style geometric seal */}
          <circle cx="32" cy="32" r="24" stroke="#161616" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="17" stroke="#161616" strokeWidth="1.4" strokeDasharray="3 2" />
          <polygon points="32,10 51,43 13,43" stroke="#161616" strokeWidth="2" fill="none" />
          <polygon points="32,54 51,21 13,21" stroke="#B47B2B" strokeWidth="1.8" fill="none" />
          <circle cx="32" cy="32" r="4.5" fill="#C81D25" />
        </svg>
      );

    case 'print_workshop':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 24 Q32 14 54 24 H10 Z" fill="#161616" />
          {/* Anvil / Woodblock press */}
          <path d="M16 44 H48 L44 54 H20 Z" fill="#161616" />
          <rect x="22" y="34" width="20" height="10" fill="#EAE2D3" stroke="#161616" strokeWidth="2" />
          {/* Vermilion stamp */}
          <rect x="27" y="26" width="10" height="8" fill="#C81D25" stroke="#161616" strokeWidth="1.5" />
          <circle cx="17" cy="32" r="2" fill="#B47B2B" />
          <circle cx="48" cy="30" r="2" fill="#C81D25" />
        </svg>
      );

    case 'vermilion_shrine':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          {/* Vermilion Torii */}
          <path d="M8 16 Q32 21 56 16 L54 22 Q32 25 10 22 Z" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <rect x="14" y="27" width="36" height="4.5" fill="#C81D25" stroke="#161616" strokeWidth="1.5" />
          <rect x="19" y="22" width="5" height="34" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <rect x="40" y="22" width="5" height="34" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <rect x="29" y="21" width="6" height="8" fill="#161616" />
        </svg>
      );

    case 'ink_path':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 32 H56 M32 8 V56" stroke="#161616" strokeWidth="3" strokeDasharray="6 4" />
          <circle cx="32" cy="32" r="8" fill="#EAE2D3" stroke="#161616" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="3" fill="#161616" />
        </svg>
      );

    case 'tenshu_castle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          {/* Base stone wall */}
          <path d="M8 58 L14 44 H50 L56 58 Z" fill="#3D3A35" stroke="#161616" strokeWidth="2" />
          {/* Lower tier */}
          <rect x="16" y="34" width="32" height="10" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M10 34 Q32 26 54 34 Z" fill="#161616" />
          {/* Middle tier */}
          <rect x="21" y="22" width="22" height="9" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M16 22 Q32 15 48 22 Z" fill="#161616" />
          {/* Top roof & spire */}
          <path d="M22 14 Q32 7 42 14 Z" fill="#C81D25" stroke="#161616" strokeWidth="1.5" />
          <line x1="32" y1="4" x2="32" y2="10" stroke="#B47B2B" strokeWidth="2.5" />
        </svg>
      );

    case 'calligraphy_academy':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M6 26 Q32 10 58 26 L53 31 H11 Z" fill="#161616" />
          <rect x="12" y="31" width="40" height="23" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <circle cx="32" cy="42" r="8" stroke="#B47B2B" strokeWidth="2" />
          <polygon points="32,35 38,46 26,46" stroke="#C81D25" strokeWidth="1.8" fill="none" />
          <path d="M8 54 H56" stroke="#161616" strokeWidth="2.8" />
        </svg>
      );

    case 'pine_soot_kiln':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M14 54 C14 26, 50 26, 50 54 Z" fill="#292524" stroke="#161616" strokeWidth="2.5" />
          <path d="M24 54 C24 38, 40 38, 40 54 Z" fill="#C81D25" />
          <path d="M28 22 Q24 12 32 8 Q38 14 35 22" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'cherry_garden':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M28 56 Q30 36 20 26 M30 42 Q40 32 48 26" stroke="#161616" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="22" r="10" fill="#C81D25" fillOpacity="0.85" />
          <circle cx="34" cy="18" r="11" fill="#C81D25" fillOpacity="0.72" />
          <circle cx="46" cy="24" r="9" fill="#C81D25" fillOpacity="0.85" />
          <circle cx="14" cy="42" r="2.5" fill="#C81D25" />
          <circle cx="50" cy="44" r="2.5" fill="#C81D25" />
        </svg>
      );

    case 'lantern_watchtower':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M16 56 L22 26 H42 L48 56 Z" fill="#EAE2D3" stroke="#161616" strokeWidth="2.5" />
          <path d="M12 26 Q32 10 52 26 Z" fill="#161616" />
          <rect x="27" y="30" width="10" height="14" rx="3" fill="#C81D25" stroke="#161616" strokeWidth="1.5" />
          <circle cx="32" cy="37" r="3" fill="#F4EFE6" />
        </svg>
      );

    case 'black_lacquer_armory':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 22 Q32 10 54 22 H10 Z" fill="#161616" />
          <rect x="14" y="22" width="36" height="32" fill="#292524" stroke="#161616" strokeWidth="2.5" />
          <path d="M22 30 H42 L38 48 H26 Z" fill="#161616" stroke="#B47B2B" strokeWidth="2" />
          <path d="M24 36 H40 M26 42 H38" stroke="#C81D25" strokeWidth="2" />
        </svg>
      );

    case 'mulberry_paper_mill':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="14" y="20" width="36" height="34" fill="#F4EFE6" stroke="#161616" strokeWidth="2.5" />
          <path d="M10 20 Q32 8 54 20 Z" fill="#161616" />
          <rect x="22" y="28" width="20" height="18" fill="#EAE2D3" stroke="#B47B2B" strokeWidth="2" />
          <path d="M26 34 H38 M26 40 H36" stroke="#161616" strokeWidth="2" />
        </svg>
      );

    case 'shadow_stables':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 26 Q32 12 56 26 H8 Z" fill="#161616" />
          <path d="M14 26 V54 M50 26 V54" stroke="#161616" strokeWidth="3" />
          {/* Horse head silhouette */}
          <path d="M24 50 L28 32 L38 28 L44 36 L36 42 L38 50 Z" fill="#161616" />
          <circle cx="35" cy="34" r="1.8" fill="#C81D25" />
        </svg>
      );

    case 'forbidden_library':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M6 24 Q32 8 58 24 L52 29 H12 Z" fill="#C81D25" stroke="#161616" strokeWidth="2" />
          <rect x="12" y="29" width="40" height="25" fill="#161616" stroke="#161616" strokeWidth="2" />
          <rect x="18" y="34" width="6" height="16" fill="#F4EFE6" />
          <rect x="29" y="34" width="6" height="16" fill="#B47B2B" />
          <rect x="40" y="34" width="6" height="16" fill="#F4EFE6" />
        </svg>
      );

    case 'zen_tea_pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 28 Q32 12 56 28 L50 32 H14 Z" fill="#292524" stroke="#161616" strokeWidth="1.8" />
          <rect x="16" y="32" width="32" height="22" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M24 44 C24 38, 40 38, 40 44 C40 49, 24 49, 24 44 Z" fill="#161616" />
          <path d="M29 36 Q27 31 31 28 M35 36 Q37 31 33 28" stroke="#B47B2B" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 54 H52" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );

    case 'calligraphic_bridge':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M6 44 Q32 20 58 44" stroke="#C81D25" strokeWidth="4" strokeLinecap="round" />
          <path d="M8 50 Q32 28 56 50" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 42 V35 M32 34 V27 M46 42 V35" stroke="#161616" strokeWidth="2.5" />
          <path d="M10 54 Q22 50 32 54 T54 54" stroke="#57534E" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
      );

    case 'spearman_barracks':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 26 Q32 12 54 26 H10 Z" fill="#161616" />
          <rect x="14" y="26" width="36" height="28" fill="#EAE2D3" stroke="#161616" strokeWidth="2.2" />
          <line x1="22" y1="52" x2="42" y2="16" stroke="#161616" strokeWidth="2.5" />
          <line x1="42" y1="52" x2="22" y2="16" stroke="#161616" strokeWidth="2.5" />
          <polygon points="42,12 45,20 38,18" fill="#C81D25" />
          <polygon points="22,12 19,20 26,18" fill="#C81D25" />
        </svg>
      );

    case 'astronomy_observatory':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M16 56 L22 30 H42 L48 56 Z" fill="#EAE2D3" stroke="#161616" strokeWidth="2.2" />
          <circle cx="32" cy="24" r="14" stroke="#161616" strokeWidth="2.4" fill="#F4EFE6" />
          <ellipse cx="32" cy="24" rx="14" ry="5" stroke="#B47B2B" strokeWidth="1.8" transform="rotate(-25 32 24)" />
          <circle cx="32" cy="24" r="4" fill="#C81D25" />
          <circle cx="42" cy="14" r="2" fill="#B47B2B" />
        </svg>
      );

    case 'bronze_bell_foundry':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 20 H54 L48 26 H16 Z" fill="#161616" />
          <path d="M20 26 C20 26 16 48 16 52 H48 C48 48 44 26 44 26 Z" fill="#B47B2B" stroke="#161616" strokeWidth="2.4" />
          <path d="M24 38 H40 M26 44 H38" stroke="#161616" strokeWidth="1.8" />
          <circle cx="32" cy="52" r="4" fill="#C81D25" />
        </svg>
      );

    case 'karesansui_garden':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="8" y="14" width="48" height="38" rx="3" fill="#F4EFE6" stroke="#161616" strokeWidth="2.4" />
          <path d="M12 24 Q24 20 36 24 T52 24 M12 34 Q24 30 36 34 T52 34 M12 44 Q24 40 36 44 T52 44" stroke="#57534E" strokeWidth="1.6" />
          <path d="M20 36 C18 28 28 24 31 33 C32 37 22 38 20 36 Z" fill="#292524" stroke="#161616" strokeWidth="1.8" />
          <path d="M40 30 C40 24 48 24 48 31 C48 34 40 34 40 30 Z" fill="#292524" stroke="#161616" strokeWidth="1.8" />
          <circle cx="32" cy="18" r="2.5" fill="#B47B2B" />
        </svg>
      );

    case 'legends_pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 26 Q32 8 56 26 L50 30 H14 Z" fill="#C81D25" stroke="#161616" strokeWidth="2" />
          <rect x="14" y="30" width="36" height="24" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <path d="M22 50 L42 32 M42 50 L22 32" stroke="#161616" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="20" r="4" fill="#B47B2B" stroke="#161616" strokeWidth="1.4" />
          <path d="M10 54 H54" stroke="#161616" strokeWidth="2.5" />
        </svg>
      );

    case 'sword_training_hall':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 26 Q32 12 54 26 H10 Z" fill="#161616" />
          <rect x="14" y="26" width="36" height="28" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <path d="M20 48 Q32 34 44 20" stroke="#C81D25" strokeWidth="3" strokeLinecap="round" />
          <path d="M44 48 Q32 34 20 20" stroke="#161616" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'fireworks_workshop':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="16" y="30" width="32" height="24" fill="#292524" stroke="#161616" strokeWidth="2.2" />
          <path d="M12 30 Q32 18 52 30 Z" fill="#161616" />
          <circle cx="32" cy="14" r="4" fill="#C81D25" />
          <path d="M32 4 V8 M22 14 H26 M38 14 H42 M25 7 L28 10 M39 7 L36 10" stroke="#B47B2B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'ancestors_shrine':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 22 H54 M16 22 V54 M48 22 V54" stroke="#C81D25" strokeWidth="4" />
          <path d="M24 34 H40 V54 H24 Z" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <circle cx="32" cy="42" r="4" fill="#B47B2B" />
        </svg>
      );

    case 'whetstone_quarry':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <polygon points="10,52 24,24 44,28 54,52" fill="#57534E" stroke="#161616" strokeWidth="2.2" />
          <polygon points="22,52 34,32 48,52" fill="#EAE2D3" stroke="#161616" strokeWidth="2" />
          <path d="M18 18 L34 26" stroke="#B47B2B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'imperial_calligraphy_pavilion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 24 Q32 8 56 24 L50 28 H14 Z" fill="#161616" />
          <rect x="14" y="28" width="36" height="26" fill="#F4EFE6" stroke="#B47B2B" strokeWidth="2.4" />
          <circle cx="32" cy="41" r="8" stroke="#C81D25" strokeWidth="2.4" />
        </svg>
      );

    case 'cedar_warehouse':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="10" y="24" width="44" height="30" fill="#EAE2D3" stroke="#161616" strokeWidth="2.4" />
          <path d="M6 24 L32 10 L58 24 Z" fill="#292524" stroke="#161616" strokeWidth="2" />
          <circle cx="22" cy="42" r="5" fill="#B47B2B" stroke="#161616" strokeWidth="1.5" />
          <circle cx="32" cy="42" r="5" fill="#B47B2B" stroke="#161616" strokeWidth="1.5" />
          <circle cx="42" cy="42" r="5" fill="#B47B2B" stroke="#161616" strokeWidth="1.5" />
        </svg>
      );

    case 'shogun_military_academy':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 56 L14 40 H50 L56 56 Z" fill="#292524" stroke="#161616" strokeWidth="2" />
          <rect x="14" y="26" width="36" height="14" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M8 26 Q32 10 56 26 Z" fill="#C81D25" stroke="#161616" strokeWidth="2" />
          <circle cx="32" cy="33" r="4" fill="#B47B2B" />
        </svg>
      );

    case 'celestial_nine_roof_pagoda':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M12 54 H52" stroke="#161616" strokeWidth="3" />
          <path d="M12 48 Q32 40 52 48 Z" fill="#161616" />
          <path d="M16 38 Q32 30 48 38 Z" fill="#C81D25" />
          <path d="M20 28 Q32 20 44 28 Z" fill="#161616" />
          <path d="M24 18 Q32 10 40 18 Z" fill="#B47B2B" stroke="#161616" strokeWidth="1.5" />
          <line x1="32" y1="4" x2="32" y2="12" stroke="#B47B2B" strokeWidth="3" />
        </svg>
      );

    case 'shinsengumi_dojo':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 26 Q32 10 56 26 H8 Z" fill="#2E4A62" stroke="#161616" strokeWidth="2" />
          <rect x="14" y="26" width="36" height="28" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <path d="M18 44 L26 36 L34 44 L42 36 L46 40" stroke="#2E4A62" strokeWidth="3" />
          <path d="M22 30 H42" stroke="#C81D25" strokeWidth="2.5" />
        </svg>
      );

    case 'wind_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <circle cx="32" cy="32" r="22" stroke="#2F5D50" strokeWidth="2.5" fill="#F4EFE6" />
          <path d="M16 26 Q32 14 48 26 M14 36 Q32 24 50 36 M20 46 Q32 38 44 46" stroke="#2F5D50" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'thunder_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <circle cx="32" cy="32" r="22" stroke="#B47B2B" strokeWidth="2.5" fill="#F4EFE6" />
          <path d="M36 12 L22 34 H33 L28 52 L44 28 H32 Z" fill="#B47B2B" stroke="#161616" strokeWidth="1.6" />
        </svg>
      );

    case 'vermilion_fire_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <circle cx="32" cy="32" r="22" stroke="#C81D25" strokeWidth="2.5" fill="#F4EFE6" />
          <path d="M32 12 C42 24 46 36 38 46 C34 50 28 50 24 46 C18 38 22 24 32 12 Z" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <circle cx="32" cy="38" r="5" fill="#B47B2B" />
        </svg>
      );

    case 'primordial_ink_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <circle cx="32" cy="32" r="22" stroke="#161616" strokeWidth="3" fill="#EAE2D3" />
          <circle cx="32" cy="32" r="13" fill="#161616" />
          <circle cx="32" cy="32" r="4" fill="#F4EFE6" />
        </svg>
      );

    case 'scroll_exchange':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="12" y="18" width="40" height="28" rx="4" fill="#F4EFE6" stroke="#161616" strokeWidth="2.4" />
          <rect x="8" y="14" width="6" height="36" rx="2" fill="#B47B2B" stroke="#161616" strokeWidth="1.6" />
          <rect x="50" y="14" width="6" height="36" rx="2" fill="#B47B2B" stroke="#161616" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="6" fill="#C81D25" />
        </svg>
      );

    case 'legendary_armory':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M10 24 Q32 8 54 24 H10 Z" fill="#161616" />
          <rect x="14" y="24" width="36" height="30" fill="#292524" stroke="#B47B2B" strokeWidth="2.4" />
          <path d="M22 48 L42 28 M42 48 L22 28" stroke="#B47B2B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'sacred_onsen':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <ellipse cx="32" cy="44" rx="22" ry="12" fill="#EAE2D3" stroke="#161616" strokeWidth="2.4" />
          <ellipse cx="32" cy="44" rx="15" ry="7" fill="#2E4A62" />
          <path d="M22 30 Q18 22 24 14 M32 28 Q28 18 34 10 M42 30 Q38 22 44 14" stroke="#C81D25" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'imperial_scriptorium':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M6 26 Q32 8 58 26 H6 Z" fill="#C81D25" stroke="#161616" strokeWidth="2" />
          <rect x="12" y="26" width="40" height="28" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <path d="M20 34 H44 M20 42 H40 M20 48 H34" stroke="#161616" strokeWidth="2.2" />
        </svg>
      );

    case 'tengu_watchtower':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M20 56 L26 22 H38 L44 56 Z" fill="#292524" stroke="#161616" strokeWidth="2.2" />
          <path d="M8 22 Q32 8 56 22 Z" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <circle cx="32" cy="34" r="5" fill="#B47B2B" />
        </svg>
      );

    case 'deities_shrine':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M8 20 Q32 10 56 20 L50 26 H14 Z" fill="#B47B2B" stroke="#161616" strokeWidth="2" />
          <rect x="14" y="26" width="36" height="28" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <circle cx="32" cy="40" r="9" stroke="#C81D25" strokeWidth="2.5" />
          <circle cx="32" cy="40" r="3" fill="#B47B2B" />
        </svg>
      );

    case 'grand_tenshu_keep':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M6 58 L12 42 H52 L58 58 Z" fill="#292524" stroke="#161616" strokeWidth="2" />
          <rect x="14" y="30" width="36" height="12" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M8 30 Q32 20 56 30 Z" fill="#161616" />
          <rect x="20" y="18" width="24" height="10" fill="#F4EFE6" stroke="#161616" strokeWidth="2" />
          <path d="M14 18 Q32 8 50 18 Z" fill="#C81D25" stroke="#B47B2B" strokeWidth="1.8" />
          <circle cx="32" cy="8" r="3.5" fill="#B47B2B" />
        </svg>
      );

    case 'horizon_grand_torii':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M4 16 Q32 24 60 16 L56 24 Q32 30 8 24 Z" fill="#C81D25" stroke="#161616" strokeWidth="2" />
          <rect x="12" y="28" width="40" height="5" fill="#C81D25" stroke="#161616" strokeWidth="1.6" />
          <rect x="16" y="24" width="6" height="32" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <rect x="42" y="24" width="6" height="32" fill="#C81D25" stroke="#161616" strokeWidth="1.8" />
          <circle cx="32" cy="42" r="6" fill="#B47B2B" />
        </svg>
      );

    case 'amaterasu_celestial_palace':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <circle cx="32" cy="18" r="12" fill="#C81D25" fillOpacity="0.85" />
          <path d="M8 34 Q32 20 56 34 H8 Z" fill="#B47B2B" stroke="#161616" strokeWidth="2" />
          <rect x="12" y="34" width="40" height="22" fill="#F4EFE6" stroke="#161616" strokeWidth="2.2" />
          <circle cx="32" cy="45" r="5" fill="#B47B2B" />
        </svg>
      );
  }
};

interface CardArtProps {
  cardId: string;
  infusedGlyph?: GlyphElement;
  className?: string;
}

export const CardIllustration: React.FC<CardArtProps> = ({
  cardId,
  infusedGlyph,
  className = 'w-12 h-12',
}) => {
  const accent =
    infusedGlyph === 'vermilion'
      ? '#C81D25'
      : infusedGlyph === 'lightning' || infusedGlyph === 'wind'
      ? '#B47B2B'
      : '#161616';

  if (cardId.startsWith('glyph_') || cardId === 'transmute_talisman') {
    const color =
      cardId === 'glyph_vermilion'
        ? '#C81D25'
        : cardId === 'glyph_stone' || cardId === 'glyph_mist'
        ? '#292524'
        : '#B47B2B';
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="32" cy="32" r="24" stroke="#161616" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="18" stroke={color} strokeWidth="2" strokeDasharray="4 2" />
        {cardId === 'glyph_lightning' && (
          <path d="M36 12 L22 34 H33 L28 52 L44 28 H32 Z" fill={color} stroke="#161616" strokeWidth="1.5" />
        )}
        {cardId === 'glyph_stone' && (
          <polygon points="32,12 50,24 44,48 20,48 14,24" fill="#EAE2D3" stroke="#161616" strokeWidth="2.5" />
        )}
        {cardId === 'glyph_wind' && (
          <path d="M14 26 Q32 16 48 26 M12 36 Q34 26 52 36 M18 46 Q34 38 46 46" stroke={color} strokeWidth="3" strokeLinecap="round" />
        )}
        {cardId === 'glyph_vermilion' && (
          <circle cx="32" cy="32" r="10" fill="#C81D25" stroke="#161616" strokeWidth="2" />
        )}
        {cardId === 'glyph_mist' && (
          <path d="M16 28 Q26 20 36 28 T50 28 M14 40 Q26 32 38 40 T52 40" stroke="#292524" strokeWidth="3.2" strokeLinecap="round" />
        )}
        {cardId === 'glyph_duplication' && (
          <>
            <rect x="20" y="20" width="14" height="18" fill="#EAE2D3" stroke="#161616" strokeWidth="2" />
            <rect x="30" y="26" width="14" height="18" fill="#B47B2B" stroke="#161616" strokeWidth="2" />
          </>
        )}
        {cardId === 'transmute_talisman' && (
          <path d="M20 32 A12 12 0 1 1 44 32 M44 32 L38 26 M44 32 L50 26" stroke="#C81D25" strokeWidth="3" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  if (cardId === 'ink_dragon_ryu') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M10 46 Q24 14 38 32 T56 18" stroke="#161616" strokeWidth="6" strokeLinecap="round" />
        <path d="M12 46 Q24 18 38 32 T54 18" stroke="#C81D25" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="52" cy="18" r="4" fill="#B47B2B" />
      </svg>
    );
  }

  if (cardId === 'ink_cavalry' || cardId === 'cavalry_general') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M12 46 L24 30 L42 28 L52 36 L44 50 M22 46 V54 M42 46 V54" stroke="#161616" strokeWidth="4" strokeLinecap="round" />
        <circle cx="30" cy="18" r="6" fill="#161616" />
        <path d="M32 24 L56 14" stroke="#C81D25" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (cardId === 'taiko_drummer') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="32" cy="34" r="18" fill="#EAE2D3" stroke="#161616" strokeWidth="3" />
        <circle cx="32" cy="34" r="10" stroke="#C81D25" strokeWidth="2.5" />
        <path d="M14 14 L26 26 M50 14 L38 26" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (cardId === 'shikigami_summoner') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <polygon points="32,10 48,30 32,54 16,30" fill="#F4EFE6" stroke="#161616" strokeWidth="2.5" />
        <circle cx="32" cy="30" r="6" fill="#C81D25" />
      </svg>
    );
  }

  if (cardId === 'calligraphy_slash' || cardId === 'ink_storm_seal' || cardId === 'ink_barrier' || cardId === 'ink_overcharge') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        {cardId === 'calligraphy_slash' && (
          <path d="M10 48 Q32 24 54 14" stroke="#C81D25" strokeWidth="6" strokeLinecap="round" />
        )}
        {cardId === 'ink_barrier' && (
          <path d="M18 14 H46 V34 C46 46, 32 54, 32 54 C32 54, 18 46, 18 34 Z" fill="#EAE2D3" stroke="#161616" strokeWidth="3" />
        )}
        {cardId === 'ink_overcharge' && (
          <path d="M32 10 L18 34 H32 L26 54 L46 28 H32 Z" fill="#161616" stroke="#B47B2B" strokeWidth="2" />
        )}
        {cardId === 'ink_storm_seal' && (
          <path d="M14 22 Q32 10 50 22 M14 34 Q32 22 50 34 M18 46 L14 54 M34 46 L30 54 M48 46 L44 54" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  if (cardId === 'bamboo_barricade') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M16 14 V52 M26 12 V52 M38 12 V52 M48 14 V52" stroke="#161616" strokeWidth="4" strokeLinecap="round" />
        <path d="M10 24 H54 M10 40 H54" stroke="#B47B2B" strokeWidth="3" />
      </svg>
    );
  }

  if (cardId === 'ink_rain') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M16 14 L12 28 M32 10 L28 26 M48 14 L44 28 M22 32 L18 48 M38 30 L34 46 M50 34 L46 50" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="54" r="3" fill="#C81D25" />
        <circle cx="42" cy="54" r="2.5" fill="#161616" />
      </svg>
    );
  }

  if (cardId === 'haste_seal') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="32" cy="32" r="22" stroke="#C81D25" strokeWidth="2.5" />
        <path d="M22 20 L38 32 L22 44 M34 20 L48 32 L34 44" stroke="#161616" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (cardId.includes('archer') || cardId === 'gunner') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="26" cy="18" r="7" fill="#161616" />
        <path d="M16 52 L24 28 L34 52" stroke="#161616" strokeWidth="3.5" strokeLinecap="round" />
        {cardId === 'gunner' ? (
          <>
            <path d="M24 34 H54" stroke="#161616" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="56" cy="34" r="4" fill="#C81D25" />
          </>
        ) : (
          <>
            <path d="M40 14 Q52 32 40 50" stroke={accent} strokeWidth="3" />
            <line x1="40" y1="14" x2="40" y2="50" stroke="#57534E" strokeWidth="1.2" />
            <path d="M26 32 H54" stroke="#161616" strokeWidth="2.2" />
          </>
        )}
      </svg>
    );
  }

  if (cardId === 'monk' || cardId === 'seal_master') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="32" cy="17" r="7" fill="#161616" />
        <path d="M20 52 L26 26 H38 L44 52 Z" fill="#EAE2D3" stroke="#161616" strokeWidth="2.5" />
        {/* Shakujo staff */}
        <path d="M48 14 V54" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
        <circle cx="48" cy="14" r="5" stroke={accent === '#161616' ? '#B47B2B' : accent} strokeWidth="2.2" />
      </svg>
    );
  }

  if (cardId === 'ninja' || cardId === 'kage_master') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="30" cy="18" r="7" fill="#161616" />
        {/* Flowing scarf */}
        <path d="M24 22 Q10 20 8 28 Q16 28 24 25" fill="#C81D25" />
        <path d="M20 50 L30 26 L44 48" stroke="#161616" strokeWidth="4" strokeLinecap="round" />
        <path d="M36 32 L54 20" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (cardId === 'komainu' || cardId === 'ink_colossus') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <path d="M16 54 L20 26 L32 14 L44 26 L48 54 Z" fill="#3D3A35" stroke="#161616" strokeWidth="2.8" />
        <circle cx="27" cy="28" r="2.5" fill="#C81D25" />
        <circle cx="37" cy="28" r="2.5" fill="#C81D25" />
        <path d="M24 38 H40" stroke="#EAE2D3" strokeWidth="2.5" />
      </svg>
    );
  }

  // Default: Ashigaru / Samurai / Shogun
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none">
      {/* Kabuto / Kasa */}
      <path d="M18 20 Q32 10 46 20 H18 Z" fill="#161616" />
      {cardId !== 'ashigaru' && (
        <path d="M26 14 L20 6 M38 14 L44 6" stroke="#B47B2B" strokeWidth="2.5" strokeLinecap="round" />
      )}
      <circle cx="32" cy="23" r="6" fill="#161616" />
      <path d="M20 52 L26 29 H38 L44 52 Z" fill={accent} stroke="#161616" strokeWidth="2.2" />
      {/* Katana / Spear */}
      <path d="M44 42 L56 14" stroke="#161616" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};
