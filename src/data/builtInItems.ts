import type { GameItem } from '../types/game';

/**
 * 30 handcrafted, high-contrast vector game objects across 6 diverse themes:
 * - Furniture (家具): Sofa, Lamp, Chair, Bookshelf, Clock
 * - Animals (動物): Shiba Dog, Cat, Penguin, Octopus, Butterfly, Dinosaur
 * - Planets & Space (星球宇宙): Saturn, Earth, Rocket, Crescent Moon, UFO
 * - Bacteria & Microbes (細菌微觀): Bacteriophage, Amoeba, Coccus, DNA Helix
 * - Vehicles & Cars (汽車交通): Sports Car, Bus, Airplane, Bicycle, Submarine
 * - Everyday & Food (日常食物): Pizza, Burger, Cactus, Diamond, Guitar
 */
export const BUILT_IN_ITEMS: GameItem[] = [
  // === 家具 (Furniture) ===
  {
    id: 'sofa',
    name: '紅沙發',
    category: 'furniture',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="16" y="34" width="68" height="32" rx="10" fill="#E11D48"/>
      <rect x="22" y="42" width="26" height="20" rx="5" fill="#FB7185"/>
      <rect x="52" y="42" width="26" height="20" rx="5" fill="#FB7185"/>
      <rect x="8" y="48" width="14" height="24" rx="6" fill="#BE123C"/>
      <rect x="78" y="48" width="14" height="24" rx="6" fill="#BE123C"/>
      <rect x="14" y="60" width="72" height="14" rx="5" fill="#9F1239"/>
      <rect x="20" y="74" width="7" height="10" rx="2" fill="#78350F"/>
      <rect x="73" y="74" width="7" height="10" rx="2" fill="#78350F"/>
    </svg>`,
  },
  {
    id: 'lamp',
    name: '黃檯燈',
    category: 'furniture',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="30,18 70,18 82,52 18,52" fill="#F59E0B" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="50" cy="52" rx="32" ry="5" fill="#FDE68A"/>
      <rect x="46" y="52" width="8" height="28" fill="#475569"/>
      <path d="M28 84 Q50 74 72 84 L74 88 L26 88 Z" fill="#1E293B"/>
      <line x1="60" y1="52" x2="60" y2="66" stroke="#D97706" stroke-width="2.5"/>
      <circle cx="60" cy="68" r="3.5" fill="#FBBF24"/>
    </svg>`,
  },
  {
    id: 'chair',
    name: '木頭椅',
    category: 'furniture',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="26" y="14" width="8" height="44" rx="3" fill="#B45309"/>
      <rect x="66" y="14" width="8" height="44" rx="3" fill="#B45309"/>
      <rect x="30" y="20" width="40" height="9" rx="3" fill="#D97706"/>
      <rect x="30" y="35" width="40" height="9" rx="3" fill="#D97706"/>
      <rect x="20" y="54" width="60" height="11" rx="4" fill="#92400E"/>
      <rect x="25" y="65" width="8" height="23" rx="2" fill="#78350F"/>
      <rect x="67" y="65" width="8" height="23" rx="2" fill="#78350F"/>
      <rect x="33" y="74" width="34" height="5" fill="#B45309"/>
    </svg>`,
  },
  {
    id: 'bookshelf',
    name: '小書櫃',
    category: 'furniture',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="18" y="14" width="64" height="74" rx="5" fill="#92400E" stroke="#78350F" stroke-width="3"/>
      <rect x="24" y="20" width="52" height="28" fill="#FEF3C7"/>
      <rect x="24" y="54" width="52" height="28" fill="#FEF3C7"/>
      <rect x="27" y="25" width="9" height="23" rx="1" fill="#EF4444"/>
      <rect x="38" y="22" width="10" height="26" rx="1" fill="#3B82F6"/>
      <rect x="50" y="27" width="8" height="21" rx="1" fill="#10B981"/>
      <rect x="61" y="23" width="11" height="25" rx="1" fill="#8B5CF6"/>
      <rect x="28" y="58" width="12" height="24" rx="1" fill="#F59E0B"/>
      <rect x="42" y="62" width="9" height="20" rx="1" fill="#EC4899"/>
      <rect x="54" y="57" width="10" height="25" rx="1" fill="#06B6D4"/>
    </svg>`,
  },
  {
    id: 'clock',
    name: '掛鐘',
    category: 'furniture',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="40" fill="#0EA5E9" stroke="#0369A1" stroke-width="5"/>
      <circle cx="50" cy="50" r="32" fill="#FFFFFF"/>
      <circle cx="50" cy="24" r="2.5" fill="#0F172A"/>
      <circle cx="76" cy="50" r="2.5" fill="#0F172A"/>
      <circle cx="50" cy="76" r="2.5" fill="#0F172A"/>
      <circle cx="24" cy="50" r="2.5" fill="#0F172A"/>
      <line x1="50" y1="50" x2="50" y2="29" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/>
      <line x1="50" y1="50" x2="68" y2="50" stroke="#EF4444" stroke-width="4" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="4.5" fill="#0F172A"/>
    </svg>`,
  },

  // === 動物 (Animals) ===
  {
    id: 'shiba',
    name: '柴犬',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="18,42 26,14 44,32" fill="#EA580C"/>
      <polygon points="24,36 28,22 38,32" fill="#FED7AA"/>
      <polygon points="82,42 74,14 56,32" fill="#EA580C"/>
      <polygon points="76,36 72,22 62,32" fill="#FED7AA"/>
      <ellipse cx="50" cy="56" rx="34" ry="30" fill="#F97316"/>
      <ellipse cx="50" cy="67" rx="24" ry="18" fill="#FFF7ED"/>
      <circle cx="37" cy="50" r="4.5" fill="#1E293B"/>
      <circle cx="63" cy="50" r="4.5" fill="#1E293B"/>
      <circle cx="38" cy="48.5" r="1.5" fill="#FFF"/>
      <circle cx="64" cy="48.5" r="1.5" fill="#FFF"/>
      <ellipse cx="50" cy="60" rx="6" ry="4.5" fill="#1E293B"/>
      <path d="M44 68 Q50 74 56 68" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="30" cy="60" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
      <ellipse cx="70" cy="60" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
    </svg>`,
  },
  {
    id: 'cat',
    name: '紫黑貓',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="20,44 22,14 44,30" fill="#4C1D95"/>
      <polygon points="80,44 78,14 56,30" fill="#4C1D95"/>
      <polygon points="25,38 26,22 38,31" fill="#F472B6"/>
      <polygon points="75,38 74,22 62,31" fill="#F472B6"/>
      <circle cx="50" cy="56" r="31" fill="#5B21B6"/>
      <ellipse cx="37" cy="53" rx="6" ry="7" fill="#FACC15"/>
      <ellipse cx="63" cy="53" rx="6" ry="7" fill="#FACC15"/>
      <ellipse cx="37" cy="53" rx="2.5" ry="5.5" fill="#0F172A"/>
      <ellipse cx="63" cy="53" rx="2.5" ry="5.5" fill="#0F172A"/>
      <polygon points="46,62 54,62 50,67" fill="#F472B6"/>
      <line x1="12" y1="58" x2="28" y2="60" stroke="#DDD6FE" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="12" y1="66" x2="28" y2="65" stroke="#DDD6FE" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="88" y1="58" x2="72" y2="60" stroke="#DDD6FE" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="88" y1="66" x2="72" y2="65" stroke="#DDD6FE" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'penguin',
    name: '企鵝',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="50" cy="54" rx="28" ry="36" fill="#1E293B"/>
      <ellipse cx="50" cy="60" rx="19" ry="26" fill="#F8FAFC"/>
      <ellipse cx="22" cy="56" rx="7" ry="18" transform="rotate(18 22 56)" fill="#0F172A"/>
      <ellipse cx="78" cy="56" rx="7" ry="18" transform="rotate(-18 78 56)" fill="#0F172A"/>
      <circle cx="40" cy="36" r="4.5" fill="#FFFFFF"/>
      <circle cx="60" cy="36" r="4.5" fill="#FFFFFF"/>
      <circle cx="41" cy="36" r="2.2" fill="#0F172A"/>
      <circle cx="59" cy="36" r="2.2" fill="#0F172A"/>
      <polygon points="43,43 57,43 50,53" fill="#F97316"/>
      <ellipse cx="38" cy="88" rx="9" ry="4.5" fill="#F97316"/>
      <ellipse cx="62" cy="88" rx="9" ry="4.5" fill="#F97316"/>
    </svg>`,
  },
  {
    id: 'octopus',
    name: '章魚',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 56 C14 68 12 82 22 86 C30 88 30 74 36 66" fill="none" stroke="#EC4899" stroke-width="9" stroke-linecap="round"/>
      <path d="M40 60 C36 76 34 86 42 88" fill="none" stroke="#EC4899" stroke-width="9" stroke-linecap="round"/>
      <path d="M60 60 C64 76 66 86 58 88" fill="none" stroke="#EC4899" stroke-width="9" stroke-linecap="round"/>
      <path d="M74 56 C86 68 88 82 78 86 C70 88 70 74 64 66" fill="none" stroke="#EC4899" stroke-width="9" stroke-linecap="round"/>
      <circle cx="50" cy="40" r="26" fill="#EC4899"/>
      <circle cx="40" cy="42" r="5.5" fill="#FFFFFF"/>
      <circle cx="60" cy="42" r="5.5" fill="#FFFFFF"/>
      <circle cx="41" cy="42" r="2.8" fill="#0F172A"/>
      <circle cx="59" cy="42" r="2.8" fill="#0F172A"/>
      <path d="M44 53 Q50 58 56 53" fill="none" stroke="#831843" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'butterfly',
    name: '蝴蝶',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="30" cy="36" rx="20" ry="18" fill="#06B6D4" stroke="#0E7490" stroke-width="3"/>
      <ellipse cx="70" cy="36" rx="20" ry="18" fill="#06B6D4" stroke="#0E7490" stroke-width="3"/>
      <ellipse cx="34" cy="64" rx="15" ry="15" fill="#22D3EE" stroke="#0E7490" stroke-width="3"/>
      <ellipse cx="66" cy="64" rx="15" ry="15" fill="#22D3EE" stroke="#0E7490" stroke-width="3"/>
      <circle cx="28" cy="35" r="6" fill="#FEF08A"/>
      <circle cx="72" cy="35" r="6" fill="#FEF08A"/>
      <rect x="46" y="28" width="8" height="46" rx="4" fill="#1E293B"/>
      <path d="M48 28 Q40 14 34 16" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
      <path d="M52 28 Q60 14 66 16" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'dino',
    name: '小恐龍',
    category: 'animal',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="36,22 44,14 48,24" fill="#F59E0B"/>
      <polygon points="30,36 36,26 42,36" fill="#F59E0B"/>
      <polygon points="24,52 30,42 36,52" fill="#F59E0B"/>
      <path d="M16 74 Q32 76 38 60 L38 30 Q38 18 54 18 L74 18 Q84 18 84 30 Q84 42 70 42 L58 42 L58 58 Q68 62 68 78 L68 86 L54 86 L54 74 L44 74 L44 86 L30 86 L30 78 Q18 82 16 74 Z" fill="#16A34A"/>
      <circle cx="68" cy="27" r="4" fill="#FFFFFF"/>
      <circle cx="69" cy="27" r="2" fill="#0F172A"/>
      <path d="M68 36 L78 36" stroke="#14532D" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  },

  // === 星球與宇宙 (Planets & Space) ===
  {
    id: 'saturn',
    name: '土星',
    category: 'planet',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="50" cy="50" rx="44" ry="14" transform="rotate(-22 50 50)" fill="none" stroke="#FBBF24" stroke-width="8"/>
      <circle cx="50" cy="50" r="24" fill="#F59E0B"/>
      <path d="M29 44 Q50 52 71 42" fill="none" stroke="#D97706" stroke-width="5"/>
      <path d="M28 56 Q50 64 72 54" fill="none" stroke="#B45309" stroke-width="4"/>
      <path d="M10 66 A44 14 -22 0 0 90 34" fill="none" stroke="#FDE68A" stroke-width="6" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'earth',
    name: '地球',
    category: 'planet',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="38" fill="#2563EB"/>
      <path d="M24 38 Q36 26 48 34 Q44 48 34 52 Q24 50 24 38 Z" fill="#22C55E"/>
      <path d="M56 24 Q74 28 78 46 Q68 54 58 46 Q52 36 56 24 Z" fill="#22C55E"/>
      <path d="M44 60 Q62 58 68 74 Q54 84 42 74 Z" fill="#16A34A"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#1D4ED8" stroke-width="3"/>
    </svg>`,
  },
  {
    id: 'rocket',
    name: '火箭',
    category: 'planet',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="34,62 18,78 34,74" fill="#EF4444"/>
      <polygon points="66,62 82,78 66,74" fill="#EF4444"/>
      <path d="M50 10 C64 24 68 46 66 72 L34 72 C32 46 36 24 50 10 Z" fill="#E2E8F0" stroke="#475569" stroke-width="3"/>
      <path d="M50 10 C56 18 60 25 62 32 L38 32 C40 25 44 18 50 10 Z" fill="#EF4444"/>
      <circle cx="50" cy="48" r="9" fill="#38BDF8" stroke="#0284C7" stroke-width="3"/>
      <polygon points="40,74 60,74 50,92" fill="#F97316"/>
      <polygon points="44,74 56,74 50,86" fill="#FACC15"/>
    </svg>`,
  },
  {
    id: 'moon',
    name: '彎月',
    category: 'planet',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M66 16 A36 36 0 1 0 82 72 A28 28 0 1 1 66 16 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="74,26 77,33 84,33 78,37 80,44 74,40 68,44 70,37 64,33 71,33" fill="#FEF08A"/>
    </svg>`,
  },
  {
    id: 'ufo',
    name: '幽浮',
    category: 'planet',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="36,58 64,58 78,90 22,90" fill="#A7F3D0" opacity="0.65"/>
      <path d="M30 44 A20 18 0 0 1 70 44 Z" fill="#38BDF8" stroke="#0369A1" stroke-width="3"/>
      <ellipse cx="50" cy="50" rx="40" ry="13" fill="#64748B" stroke="#334155" stroke-width="3"/>
      <circle cx="28" cy="50" r="4" fill="#FACC15"/>
      <circle cx="50" cy="54" r="4" fill="#F43F5E"/>
      <circle cx="72" cy="50" r="4" fill="#4ADE80"/>
    </svg>`,
  },

  // === 細菌與微觀 (Bacteria & Microbes) ===
  {
    id: 'phage',
    name: '噬菌體',
    category: 'bacteria',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="50,10 72,24 72,46 50,58 28,46 28,24" fill="#8B5CF6" stroke="#5B21B6" stroke-width="3"/>
      <polygon points="50,18 64,27 64,42 50,50 36,42 36,27" fill="#C4B5FD"/>
      <rect x="45" y="58" width="10" height="18" fill="#6D28D9"/>
      <path d="M45 74 L24 80 L18 92" fill="none" stroke="#4C1D95" stroke-width="4" stroke-linecap="round"/>
      <path d="M47 76 L36 84 L32 94" fill="none" stroke="#4C1D95" stroke-width="4" stroke-linecap="round"/>
      <path d="M55 74 L76 80 L82 92" fill="none" stroke="#4C1D95" stroke-width="4" stroke-linecap="round"/>
      <path d="M53 76 L64 84 L68 94" fill="none" stroke="#4C1D95" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'amoeba',
    name: '綠細菌',
    category: 'bacteria',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 22 C44 10 64 14 70 28 C84 30 90 48 78 60 C84 74 68 88 54 80 C40 90 20 82 22 66 C10 56 14 34 30 22 Z" fill="#84CC16" stroke="#3F6212" stroke-width="4"/>
      <circle cx="46" cy="46" r="11" fill="#365314"/>
      <circle cx="43" cy="43" r="3.5" fill="#BEF264"/>
      <circle cx="64" cy="60" r="6" fill="#ECFCCB"/>
      <circle cx="32" cy="64" r="4.5" fill="#ECFCCB"/>
      <circle cx="62" cy="34" r="4" fill="#ECFCCB"/>
    </svg>`,
  },
  {
    id: 'virus',
    name: '刺球病毒',
    category: 'bacteria',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <line x1="50" y1="12" x2="50" y2="88" stroke="#DC2626" stroke-width="6" stroke-linecap="round"/>
      <line x1="12" y1="50" x2="88" y2="50" stroke="#DC2626" stroke-width="6" stroke-linecap="round"/>
      <line x1="22" y1="22" x2="78" y2="78" stroke="#DC2626" stroke-width="6" stroke-linecap="round"/>
      <line x1="78" y1="22" x2="22" y2="78" stroke="#DC2626" stroke-width="6" stroke-linecap="round"/>
      <circle cx="50" cy="12" r="5" fill="#991B1B"/>
      <circle cx="50" cy="88" r="5" fill="#991B1B"/>
      <circle cx="12" cy="50" r="5" fill="#991B1B"/>
      <circle cx="88" cy="50" r="5" fill="#991B1B"/>
      <circle cx="22" cy="22" r="5" fill="#991B1B"/>
      <circle cx="78" cy="78" r="5" fill="#991B1B"/>
      <circle cx="78" cy="22" r="5" fill="#991B1B"/>
      <circle cx="22" cy="78" r="5" fill="#991B1B"/>
      <circle cx="50" cy="50" r="24" fill="#EF4444" stroke="#991B1B" stroke-width="3"/>
      <circle cx="42" cy="44" r="4.5" fill="#FCA5A5"/>
      <circle cx="58" cy="56" r="5.5" fill="#FCA5A5"/>
    </svg>`,
  },
  {
    id: 'dna',
    name: 'DNA螺旋',
    category: 'bacteria',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <line x1="34" y1="22" x2="66" y2="22" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
      <line x1="38" y1="36" x2="62" y2="36" stroke="#10B981" stroke-width="5" stroke-linecap="round"/>
      <line x1="38" y1="64" x2="62" y2="64" stroke="#EC4899" stroke-width="5" stroke-linecap="round"/>
      <line x1="34" y1="78" x2="66" y2="78" stroke="#3B82F6" stroke-width="5" stroke-linecap="round"/>
      <path d="M28 12 C28 38 72 38 72 50 C72 62 28 62 28 88" fill="none" stroke="#0284C7" stroke-width="8" stroke-linecap="round"/>
      <path d="M72 12 C72 38 28 38 28 50 C28 62 72 62 72 88" fill="none" stroke="#7C3AED" stroke-width="8" stroke-linecap="round"/>
    </svg>`,
  },

  // === 汽車與交通工具 (Cars & Vehicles) ===
  {
    id: 'car',
    name: '紅跑車',
    category: 'vehicle',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 50 L34 32 L68 32 L78 50 Z" fill="#38BDF8" stroke="#DC2626" stroke-width="4" stroke-linejoin="round"/>
      <rect x="10" y="48" width="80" height="22" rx="9" fill="#EF4444"/>
      <rect x="14" y="54" width="10" height="6" rx="2" fill="#FEF08A"/>
      <rect x="76" y="54" width="10" height="6" rx="2" fill="#FCA5A5"/>
      <circle cx="28" cy="72" r="11" fill="#1E293B"/>
      <circle cx="28" cy="72" r="5" fill="#CBD5E1"/>
      <circle cx="72" cy="72" r="11" fill="#1E293B"/>
      <circle cx="72" cy="72" r="5" fill="#CBD5E1"/>
    </svg>`,
  },
  {
    id: 'bus',
    name: '校車',
    category: 'vehicle',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="28" width="80" height="44" rx="8" fill="#FACC15" stroke="#CA8A04" stroke-width="3"/>
      <rect x="16" y="35" width="18" height="16" rx="3" fill="#38BDF8"/>
      <rect x="39" y="35" width="18" height="16" rx="3" fill="#38BDF8"/>
      <rect x="62" y="35" width="22" height="16" rx="3" fill="#38BDF8"/>
      <rect x="10" y="56" width="80" height="5" fill="#1E293B"/>
      <circle cx="28" cy="74" r="10" fill="#1E293B"/>
      <circle cx="28" cy="74" r="4" fill="#94A3B8"/>
      <circle cx="72" cy="74" r="10" fill="#1E293B"/>
      <circle cx="72" cy="74" r="4" fill="#94A3B8"/>
    </svg>`,
  },
  {
    id: 'airplane',
    name: '飛機',
    category: 'vehicle',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 10 L57 38 L88 52 L88 60 L57 52 L55 76 L68 84 L68 90 L50 84 L32 90 L32 84 L45 76 L43 52 L12 60 L12 52 L43 38 Z" fill="#0284C7" stroke="#0369A1" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="50" cy="30" rx="4" ry="8" fill="#BAE6FD"/>
    </svg>`,
  },
  {
    id: 'bicycle',
    name: '腳踏車',
    category: 'vehicle',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="68" r="16" fill="none" stroke="#1E293B" stroke-width="5"/>
      <circle cx="76" cy="68" r="16" fill="none" stroke="#1E293B" stroke-width="5"/>
      <polyline points="24,68 44,44 68,44 50,68 24,68" fill="none" stroke="#10B981" stroke-width="5" stroke-linejoin="round"/>
      <line x1="68" y1="44" x2="76" y2="68" stroke="#10B981" stroke-width="5" stroke-linecap="round"/>
      <line x1="40" y1="34" x2="52" y2="34" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>
      <line x1="44" y1="44" x2="44" y2="34" stroke="#10B981" stroke-width="4"/>
      <path d="M66 34 L76 34 L72 44" fill="none" stroke="#1E293B" stroke-width="4.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'submarine',
    name: '潛水艇',
    category: 'vehicle',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M48 38 L48 20 L60 20" fill="none" stroke="#D97706" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="38" y="34" width="22" height="16" rx="4" fill="#F59E0B"/>
      <ellipse cx="52" cy="60" rx="34" ry="18" fill="#FBBF24" stroke="#B45309" stroke-width="3"/>
      <rect x="10" y="52" width="10" height="16" rx="3" fill="#EA580C"/>
      <circle cx="40" cy="60" r="6" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5"/>
      <circle cx="58" cy="60" r="6" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5"/>
      <circle cx="74" cy="60" r="5" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5"/>
    </svg>`,
  },

  // === 食物與日常 (Food & Everyday) ===
  {
    id: 'pizza',
    name: '披薩',
    category: 'everyday',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 26 Q50 10 82 26 L50 88 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round"/>
      <path d="M15 26 Q50 8 85 26" fill="none" stroke="#D97706" stroke-width="11" stroke-linecap="round"/>
      <circle cx="42" cy="42" r="6" fill="#DC2626"/>
      <circle cx="58" cy="46" r="6" fill="#DC2626"/>
      <circle cx="50" cy="64" r="6" fill="#DC2626"/>
      <circle cx="38" cy="56" r="3" fill="#16A34A"/>
      <circle cx="62" cy="36" r="3" fill="#16A34A"/>
    </svg>`,
  },
  {
    id: 'burger',
    name: '漢堡',
    category: 'everyday',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 46 C16 20 84 20 84 46 Z" fill="#F59E0B" stroke="#B45309" stroke-width="3"/>
      <circle cx="36" cy="32" r="2.2" fill="#FEF3C7"/>
      <circle cx="50" cy="28" r="2.2" fill="#FEF3C7"/>
      <circle cx="64" cy="33" r="2.2" fill="#FEF3C7"/>
      <path d="M14 52 Q24 44 34 52 T54 52 T74 52 T86 52" fill="none" stroke="#22C55E" stroke-width="7" stroke-linecap="round"/>
      <rect x="16" y="55" width="68" height="12" rx="6" fill="#78350F"/>
      <polygon points="24,55 76,55 68,66 32,66" fill="#FACC15"/>
      <path d="M18 68 L82 68 L82 76 C82 82 74 84 50 84 C26 84 18 82 18 76 Z" fill="#F59E0B" stroke="#B45309" stroke-width="3"/>
    </svg>`,
  },
  {
    id: 'cactus',
    name: '仙人掌',
    category: 'everyday',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="40" y="16" width="20" height="54" rx="10" fill="#16A34A" stroke="#14532D" stroke-width="3"/>
      <path d="M40 48 L26 48 Q20 48 20 40 L20 30" fill="none" stroke="#16A34A" stroke-width="12" stroke-linecap="round"/>
      <path d="M60 40 L74 40 Q80 40 80 32 L80 24" fill="none" stroke="#16A34A" stroke-width="12" stroke-linecap="round"/>
      <circle cx="50" cy="14" r="6" fill="#F43F5E"/>
      <polygon points="28,68 72,68 65,88 35,88" fill="#C2410C"/>
      <rect x="24" y="64" width="52" height="8" rx="3" fill="#EA580C"/>
    </svg>`,
  },
  {
    id: 'diamond',
    name: '藍鑽石',
    category: 'everyday',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <polygon points="26,22 74,22 90,42 50,86 10,42" fill="#38BDF8" stroke="#0284C7" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="26,22 74,22 64,42 36,42" fill="#BAE6FD"/>
      <polygon points="36,42 64,42 50,86" fill="#0EA5E9"/>
      <line x1="10" y1="42" x2="90" y2="42" stroke="#0284C7" stroke-width="2.5"/>
    </svg>`,
  },
  {
    id: 'guitar',
    name: '木吉他',
    category: 'everyday',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(38 50 50)">
        <rect x="46" y="10" width="8" height="36" rx="2" fill="#78350F"/>
        <rect x="43" y="6" width="14" height="10" rx="2" fill="#451A03"/>
        <circle cx="50" cy="54" r="14" fill="#EA580C"/>
        <circle cx="50" cy="74" r="20" fill="#EA580C"/>
        <circle cx="50" cy="62" r="7" fill="#451A03" stroke="#FED7AA" stroke-width="2.5"/>
        <rect x="42" y="76" width="16" height="4" rx="1" fill="#451A03"/>
      </g>
    </svg>`,
  },
];
