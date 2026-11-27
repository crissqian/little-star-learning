import type { Pet } from '@/types';

interface PetSVGProps {
  pet: Pet;
  size?: number;
  showAccessories?: boolean;
}

// Accessory rendering helpers — overlay on top of the pet
function renderHat(hat: string | null | undefined): React.ReactNode {
  if (!hat) return null;
  const hats: Record<string, React.ReactNode> = {
    crown: (
      <g key="crown">
        <path d="M 85 55 L 95 35 L 110 50 L 125 35 L 140 50 L 155 35 L 165 55 Z"
          fill="#FFD700" stroke="#E6B800" strokeWidth="2" />
        <circle cx="95" cy="35" r="4" fill="#FF6B6B" />
        <circle cx="125" cy="35" r="4" fill="#4ECDC4" />
        <circle cx="155" cy="35" r="4" fill="#FF6B6B" />
      </g>
    ),
    cap: (
      <g key="cap">
        <path d="M 80 60 Q 125 25 170 60 L 170 62 L 80 62 Z" fill="#4A90D9" />
        <ellipse cx="125" cy="62" rx="50" ry="6" fill="#3A7BC8" />
        <text x="125" y="55" textAnchor="middle" fontSize="14" fill="white" fontWeight="bold">★</text>
      </g>
    ),
    bow: (
      <g key="bow">
        <path d="M 100 55 L 120 45 L 120 65 Z" fill="#FF69B4" stroke="#E0569B" strokeWidth="1" />
        <path d="M 150 55 L 130 45 L 130 65 Z" fill="#FF69B4" stroke="#E0569B" strokeWidth="1" />
        <circle cx="125" cy="55" r="6" fill="#FF69B4" stroke="#E0569B" strokeWidth="1" />
      </g>
    ),
    santa: (
      <g key="santa">
        <path d="M 80 58 Q 125 20 170 58 L 168 62 L 82 62 Z" fill="#E63946" />
        <ellipse cx="125" cy="62" rx="48" ry="8" fill="white" />
        <circle cx="170" cy="40" r="10" fill="white" />
      </g>
    ),
  };
  return hats[hat] || null;
}

function renderClothes(clothes: string | null | undefined): React.ReactNode {
  if (!clothes) return null;
  const items: Record<string, React.ReactNode> = {
    scarf: (
      <g key="scarf">
        <path d="M 85 165 Q 125 175 165 165 L 170 185 Q 125 195 80 185 Z"
          fill="#E63946" stroke="#C1121B" strokeWidth="1" />
        <path d="M 80 185 L 75 210 L 85 210 L 90 188 Z" fill="#E63946" stroke="#C1121B" strokeWidth="1" />
        <path d="M 170 185 L 175 210 L 165 210 L 160 188 Z" fill="#E63946" stroke="#C1121B" strokeWidth="1" />
      </g>
    ),
    cape: (
      <g key="cape">
        <path d="M 75 160 Q 125 155 175 160 L 185 250 Q 125 260 65 250 Z"
          fill="#9B59B6" stroke="#8E44AD" strokeWidth="2" opacity="0.85" />
      </g>
    ),
    sweater: (
      <g key="sweater">
        <path d="M 80 160 Q 125 170 170 160 L 175 230 Q 125 240 75 230 Z"
          fill="#2ECC71" stroke="#27AE60" strokeWidth="2" />
        <line x1="125" y1="165" x2="125" y2="230" stroke="#27AE60" strokeWidth="1" opacity="0.5" />
        <line x1="95" y1="180" x2="155" y2="180" stroke="#27AE60" strokeWidth="1" opacity="0.5" />
      </g>
    ),
    uniform: (
      <g key="uniform">
        <path d="M 80 160 Q 125 170 170 160 L 175 230 Q 125 240 75 230 Z"
          fill="#34495E" stroke="#2C3E50" strokeWidth="2" />
        <rect x="120" y="165" width="10" height="15" fill="#E74C3C" />
        <circle cx="125" cy="190" r="3" fill="#F1C40F" />
        <circle cx="125" cy="205" r="3" fill="#F1C40F" />
      </g>
    ),
  };
  return items[clothes] || null;
}

function renderItem(item: string | null | undefined): React.ReactNode {
  if (!item) return null;
  const items: Record<string, React.ReactNode> = {
    ball: (
      <g key="ball">
        <circle cx="50" cy="235" r="15" fill="#E74C3C" stroke="#C0392B" strokeWidth="2" />
        <path d="M 35 235 Q 50 230 65 235" stroke="white" strokeWidth="2" fill="none" />
      </g>
    ),
    fish: (
      <g key="fish">
        <ellipse cx="200" cy="200" rx="18" ry="10" fill="#F39C12" stroke="#E67E22" strokeWidth="1" />
        <path d="M 218 200 L 230 193 L 230 207 Z" fill="#F39C12" stroke="#E67E22" strokeWidth="1" />
        <circle cx="188" cy="197" r="2" fill="#2C3E50" />
      </g>
    ),
    star_toy: (
      <g key="star_toy">
        <path d="M 200 230 L 207 248 L 226 248 L 211 260 L 217 278 L 200 267 L 183 278 L 189 260 L 174 248 L 193 248 Z"
          fill="#F1C40F" stroke="#E6B800" strokeWidth="1" />
      </g>
    ),
    umbrella: (
      <g key="umbrella">
        <path d="M 70 40 Q 125 0 180 40 Q 125 35 70 40" fill="#3498DB" stroke="#2980B9" strokeWidth="2" />
        <line x1="125" y1="40" x2="125" y2="80" stroke="#2C3E50" strokeWidth="2" />
      </g>
    ),
  };
  return items[item] || null;
}

// ============ Expression Layer ============

interface ExprParams {
  mood: string;
  eyeLX: number; eyeLY: number;
  eyeRX: number; eyeRY: number;
  eyeR: number;
  noseX: number; mouthY: number;
  eyeColor: string;
  eyeGlowColor: string;
  pupilColor: string;
  mouthColor: string;
  browColor: string;
}

function renderExpression(p: ExprParams): React.ReactNode {
  const { mood, eyeLX, eyeLY, eyeRX, eyeRY, eyeR, noseX, mouthY, eyeColor, eyeGlowColor, pupilColor, mouthColor, browColor } = p;

  if (mood === 'sick') {
    return (
      <g key="expr-sick">
        {/* Half-closed eyes */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY} Q ${eyeLX} ${eyeLY + eyeR * 0.5} ${eyeLX + eyeR} ${eyeLY} Z`} fill={eyeColor} opacity="0.7" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY} Q ${eyeRX} ${eyeRY + eyeR * 0.5} ${eyeRX + eyeR} ${eyeRY} Z`} fill={eyeColor} opacity="0.7" />
        {/* Heavy upper lids */}
        <path d={`M ${eyeLX - eyeR - 2} ${eyeLY - 1} Q ${eyeLX} ${eyeLY + 3} ${eyeLX + eyeR + 2} ${eyeLY - 1}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR - 2} ${eyeRY - 1} Q ${eyeRX} ${eyeRY + 3} ${eyeRX + eyeR + 2} ${eyeRY - 1}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Brows angled down inward (worried) */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY - eyeR - 5} L ${eyeLX + eyeR - 2} ${eyeLY - eyeR}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX + eyeR} ${eyeRY - eyeR - 5} L ${eyeRX - eyeR + 2} ${eyeRY - eyeR}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Mouth: frown */}
        <path d={`M ${noseX - 7} ${mouthY + 4} Q ${noseX} ${mouthY + 9} ${noseX + 7} ${mouthY + 4}`} stroke={mouthColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Bandage on left cheek */}
        <g transform={`rotate(-20 ${eyeLX - eyeR - 3} ${eyeLY + 14})`}>
          <rect x={eyeLX - eyeR - 14} y={eyeLY + 8} width="24" height="13" rx="3" fill="#FFCCCB" stroke="#E8A0A0" strokeWidth="1" />
          <line x1={eyeLX - eyeR - 11} y1={eyeLY + 12} x2={eyeLX - eyeR + 7} y2={eyeLY + 12} stroke="#E8A0A0" strokeWidth="0.6" />
          <line x1={eyeLX - eyeR - 11} y1={eyeLY + 17} x2={eyeLX - eyeR + 7} y2={eyeLY + 17} stroke="#E8A0A0" strokeWidth="0.6" />
        </g>
      </g>
    );
  }

  if (mood === 'hungry') {
    return (
      <g key="expr-hungry">
        {/* Drooping outer-corner eyes (tilted) */}
        <ellipse cx={eyeLX} cy={eyeLY + 1} rx={eyeR} ry={eyeR * 0.75} transform={`rotate(12 ${eyeLX} ${eyeLY})`} fill={eyeColor} />
        <ellipse cx={eyeRX} cy={eyeRY + 1} rx={eyeR} ry={eyeR * 0.75} transform={`rotate(-12 ${eyeRX} ${eyeRY})`} fill={eyeColor} />
        {/* Pupils */}
        <circle cx={eyeLX} cy={eyeLY + 1} r={eyeR * 0.3} fill={pupilColor} />
        <circle cx={eyeRX} cy={eyeRY + 1} r={eyeR * 0.3} fill={pupilColor} />
        {/* Small highlight */}
        <circle cx={eyeLX - eyeR * 0.3} cy={eyeLY - eyeR * 0.2} r={eyeR * 0.18} fill="white" opacity="0.7" />
        <circle cx={eyeRX - eyeR * 0.3} cy={eyeRY - eyeR * 0.2} r={eyeR * 0.18} fill="white" opacity="0.7" />
        {/* Brows: outer ends raised (pleading) */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY - eyeR - 5} L ${eyeLX + eyeR} ${eyeLY - eyeR - 1}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX + eyeR} ${eyeRY - eyeR - 5} L ${eyeRX - eyeR} ${eyeRY - eyeR - 1}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Mouth: frown */}
        <path d={`M ${noseX - 6} ${mouthY + 4} Q ${noseX} ${mouthY + 8} ${noseX + 6} ${mouthY + 4}`} stroke={mouthColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Blue sweat drop on right cheek */}
        <path d={`M ${eyeRX + eyeR + 6} ${eyeRY - 3} Q ${eyeRX + eyeR + 10} ${eyeRY + 5} ${eyeRX + eyeR + 6} ${eyeRY + 9} Q ${eyeRX + eyeR + 2} ${eyeRY + 5} ${eyeRX + eyeR + 6} ${eyeRY - 3} Z`} fill="#6FC0F0" opacity="0.8" />
        <circle cx={eyeRX + eyeR + 4} cy={eyeRY + 2} r="1.5" fill="white" opacity="0.6" />
      </g>
    );
  }

  if (mood === 'dirty') {
    return (
      <g key="expr-dirty">
        {/* Squinting eyes */}
        <ellipse cx={eyeLX} cy={eyeLY} rx={eyeR} ry={eyeR * 0.35} fill={eyeColor} />
        <ellipse cx={eyeRX} cy={eyeRY} rx={eyeR} ry={eyeR * 0.35} fill={eyeColor} />
        {/* Small pupils */}
        <circle cx={eyeLX} cy={eyeLY} r={eyeR * 0.2} fill={pupilColor} />
        <circle cx={eyeRX} cy={eyeRY} r={eyeR * 0.2} fill={pupilColor} />
        {/* Brows: one up, one down (uneasy) */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY - eyeR - 5} L ${eyeLX + eyeR} ${eyeLY - eyeR - 3}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY - eyeR - 2} L ${eyeRX + eyeR} ${eyeRY - eyeR - 5}`} stroke={browColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Mouth: crooked wavy */}
        <path d={`M ${noseX - 7} ${mouthY + 2} Q ${noseX - 2} ${mouthY - 1} ${noseX + 2} ${mouthY + 3} Q ${noseX + 5} ${mouthY + 1} ${noseX + 7} ${mouthY - 1}`} stroke={mouthColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Dirt spots on both cheeks */}
        <circle cx={eyeLX - eyeR - 4} cy={eyeLY + 16} r="3.5" fill="#9E9E9E" opacity="0.5" />
        <circle cx={eyeLX - eyeR - 1} cy={eyeLY + 20} r="2" fill="#9E9E9E" opacity="0.4" />
        <circle cx={eyeRX + eyeR + 4} cy={eyeRY + 16} r="3" fill="#9E9E9E" opacity="0.5" />
        <circle cx={eyeRX + eyeR + 1} cy={eyeRY + 20} r="2" fill="#9E9E9E" opacity="0.4" />
      </g>
    );
  }

  if (mood === 'happy') {
    return (
      <g key="expr-happy">
        {/* Crescent moon smile eyes (closed) */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY + 2} Q ${eyeLX} ${eyeLY - eyeR * 0.9} ${eyeLX + eyeR} ${eyeLY + 2}`} stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY + 2} Q ${eyeRX} ${eyeRY - eyeR * 0.9} ${eyeRX + eyeR} ${eyeRY + 2}`} stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Pink blush on both cheeks */}
        <ellipse cx={eyeLX - eyeR - 4} cy={eyeLY + eyeR + 4} rx="9" ry="6" fill="#FFB3C1" opacity="0.55" />
        <ellipse cx={eyeRX + eyeR + 4} cy={eyeRY + eyeR + 4} rx="9" ry="6" fill="#FFB3C1" opacity="0.55" />
        {/* ω-shaped mouth */}
        <path d={`M ${noseX - 8} ${mouthY} Q ${noseX - 3} ${mouthY + 6} ${noseX} ${mouthY + 2} Q ${noseX + 3} ${mouthY + 6} ${noseX + 8} ${mouthY}`} stroke={mouthColor} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    );
  }

  // idle — big round eyes, gentle small smile
  return (
    <g key="expr-idle">
      <circle cx={eyeLX} cy={eyeLY} r={eyeR} fill={eyeColor} />
      <circle cx={eyeRX} cy={eyeRY} r={eyeR} fill={eyeColor} />
      <circle cx={eyeLX} cy={eyeLY} r={eyeR * 0.72} fill={eyeGlowColor} opacity="0.3" />
      <circle cx={eyeRX} cy={eyeRY} r={eyeR * 0.72} fill={eyeGlowColor} opacity="0.3" />
      <circle cx={eyeLX} cy={eyeLY} r={eyeR * 0.3} fill={pupilColor} />
      <circle cx={eyeRX} cy={eyeRY} r={eyeR * 0.3} fill={pupilColor} />
      <circle cx={eyeLX - eyeR * 0.3} cy={eyeLY - eyeR * 0.3} r={eyeR * 0.25} fill="white" opacity="0.9" />
      <circle cx={eyeRX - eyeR * 0.3} cy={eyeRY - eyeR * 0.3} r={eyeR * 0.25} fill="white" opacity="0.9" />
      <circle cx={eyeLX + eyeR * 0.2} cy={eyeLY + eyeR * 0.2} r={eyeR * 0.12} fill="white" opacity="0.6" />
      <circle cx={eyeRX + eyeR * 0.2} cy={eyeRY + eyeR * 0.2} r={eyeR * 0.12} fill="white" opacity="0.6" />
      {/* Small gentle smile */}
      <path d={`M ${noseX - 5} ${mouthY + 2} Q ${noseX} ${mouthY + 5} ${noseX + 5} ${mouthY + 2}`} stroke={mouthColor} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

// ============ Ragdoll Cat (团团) ============
// Realistic Ragdoll: gray-brown mask, white blaze, white ruff, blue eyes, cream long fur
function RagdollCat({ mood }: { mood: string }) {
  return (
    <g>
      <defs>
        <linearGradient id="ragdollMask" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9C8B84" />
          <stop offset="100%" stopColor="#B7A79E" />
        </linearGradient>
        <linearGradient id="ragdollMaskLight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B7A79E" />
          <stop offset="100%" stopColor="#C8B8AE" />
        </linearGradient>
        <linearGradient id="ragdollBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDF8F2" />
          <stop offset="60%" stopColor="#FAF2E8" />
          <stop offset="100%" stopColor="#F2E8D8" />
        </linearGradient>
        <radialGradient id="ragdollHead" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FDF8F2" />
          <stop offset="70%" stopColor="#FAF4EC" />
          <stop offset="100%" stopColor="#F0E6D6" />
        </radialGradient>
      </defs>

      {/* Fluffy curled big tail — behind body */}
      <path d="M 168 200 C 215 195 235 165 228 120 C 225 98 210 85 192 85 C 198 105 198 128 190 150 C 183 170 173 188 165 198 Z"
        fill="url(#ragdollBody)" stroke="#E8D8C8" strokeWidth="1.5" />
      {/* Tail tip — gray-brown point color, solid */}
      <path d="M 228 120 C 225 98 210 85 192 85 C 198 105 196 125 190 140 C 205 135 220 132 228 120 Z"
        fill="#9C8B84" opacity="0.85" />
      {/* Tail fur texture */}
      <path d="M 200 100 Q 205 115 200 130" stroke="#E0D0C0" strokeWidth="1.2" fill="none" opacity="0.5" />
      <path d="M 195 110 Q 200 125 195 140" stroke="#E0D0C0" strokeWidth="1.2" fill="none" opacity="0.5" />

      {/* Body — cream white, round belly, 3 layers */}
      <path d="M 75 205 C 75 178 82 162 125 162 C 168 162 175 178 175 205 C 175 230 162 250 125 250 C 88 250 75 230 75 205 Z"
        fill="url(#ragdollBody)" stroke="#E8D8C8" strokeWidth="1.5" />
      <path d="M 80 210 C 80 190 95 175 125 175 C 155 175 170 190 170 210 C 170 225 155 240 125 240 C 95 240 80 225 80 210 Z"
        fill="#F0E6D6" opacity="0.35" />
      <ellipse cx="115" cy="185" rx="25" ry="15" fill="#FEFCF8" opacity="0.5" />
      {/* Long fur texture */}
      <path d="M 80 215 Q 76 228 82 240" stroke="#E8D8C8" strokeWidth="1" fill="none" />
      <path d="M 90 220 Q 87 233 92 242" stroke="#E8D8C8" strokeWidth="1" fill="none" />
      <path d="M 170 215 Q 174 228 168 240" stroke="#E8D8C8" strokeWidth="1" fill="none" />
      <path d="M 160 220 Q 163 233 158 242" stroke="#E8D8C8" strokeWidth="1" fill="none" />

      {/* Front legs — thick, cream */}
      <ellipse cx="103" cy="245" rx="12" ry="9" fill="url(#ragdollBody)" stroke="#E8D8C8" strokeWidth="1.2" />
      <ellipse cx="147" cy="245" rx="12" ry="9" fill="url(#ragdollBody)" stroke="#E8D8C8" strokeWidth="1.2" />
      {/* Pink paw pads */}
      <ellipse cx="103" cy="248" rx="5" ry="3" fill="#F4C2C2" opacity="0.7" />
      <ellipse cx="147" cy="248" rx="5" ry="3" fill="#F4C2C2" opacity="0.7" />
      <circle cx="99" cy="246" r="1.5" fill="#F4C2C2" opacity="0.6" />
      <circle cx="107" cy="246" r="1.5" fill="#F4C2C2" opacity="0.6" />
      <circle cx="143" cy="246" r="1.5" fill="#F4C2C2" opacity="0.6" />
      <circle cx="151" cy="246" r="1.5" fill="#F4C2C2" opacity="0.6" />

      {/* White chest ruff — large, fluffy */}
      <path d="M 82 150 C 76 162 84 175 125 178 C 166 175 174 162 168 150 C 158 158 92 158 82 150 Z"
        fill="#FDF8F2" stroke="#E8D8C8" strokeWidth="1" opacity="0.9" />
      <path d="M 88 155 C 86 165 92 172 125 174 C 158 172 164 165 162 155 C 152 160 98 160 88 155 Z"
        fill="#FEFCF8" opacity="0.6" />

      {/* Ears — outer: gray-brown mask color */}
      <path d="M 80 80 C 75 62 78 46 86 44 C 93 52 98 68 100 78 Z"
        fill="url(#ragdollMask)" stroke="#8A786E" strokeWidth="1.5" />
      <path d="M 170 80 C 175 62 172 46 164 44 C 157 52 152 68 150 78 Z"
        fill="url(#ragdollMask)" stroke="#8A786E" strokeWidth="1.5" />
      {/* Inner ear — warm tone #D8B4A0 */}
      <path d="M 85 75 C 84 65 87 58 91 56 C 93 62 95 70 96 76 Z"
        fill="#D8B4A0" opacity="0.8" />
      <path d="M 165 75 C 166 65 163 58 159 56 C 157 62 155 70 154 76 Z"
        fill="#D8B4A0" opacity="0.8" />

      {/* Head base — cream white circle */}
      <circle cx="125" cy="115" r="58" fill="url(#ragdollHead)" stroke="#E8D8C8" strokeWidth="1.5" />

      {/* SOLID gray-brown mask: covers upper face from ears to eyes, wrapping both cheeks */}
      {/* One continuous solid shape — no transparency, sits on top of white head */}
      <path d="M 68 60
               C 66 74 69 88 75 98
               C 72 108 71 120 75 130
               C 78 138 84 145 92 148
               C 86 142 82 134 80 126
               C 78 118 80 110 85 104
               C 90 98 96 94 102 92
               L 108 90
               C 104 86 100 80 98 74
               C 96 66 94 58 92 52
               C 84 50 74 52 68 60 Z"
        fill="#9C8B84" stroke="#8A786E" strokeWidth="1" />
      <path d="M 182 60
               C 184 74 181 88 175 98
               C 178 108 179 120 175 130
               C 172 138 166 145 158 148
               C 164 142 168 134 170 126
               C 172 118 170 110 165 104
               C 160 98 154 94 148 92
               L 142 90
               C 146 86 150 80 152 74
               C 154 66 156 58 158 52
               C 166 50 176 52 182 60 Z"
        fill="#9C8B84" stroke="#8A786E" strokeWidth="1" />
      {/* Mask top bar — connects both sides across the forehead */}
      <path d="M 68 60 C 80 52 92 50 98 52 L 92 52 C 94 58 96 66 98 74 C 100 80 104 86 108 90 L 108 88 C 100 82 92 74 88 66 C 84 58 78 54 68 60 Z"
        fill="#9C8B84" />
      <path d="M 182 60 C 170 52 158 50 152 52 L 158 52 C 156 58 154 66 152 74 C 150 80 146 86 142 90 L 142 88 C 150 82 158 74 162 66 C 166 58 172 54 182 60 Z"
        fill="#9C8B84" />
      {/* Forehead connector — solid band between the two mask sides */}
      <path d="M 92 52 C 100 48 110 47 125 47 C 140 47 150 48 158 52 C 156 58 154 66 152 74 L 142 90 L 108 90 L 98 74 C 96 66 94 58 92 52 Z"
        fill="#9C8B84" stroke="#8A786E" strokeWidth="0.8" />
      {/* Mask highlight layer — subtle lighter tone on upper area */}
      <path d="M 95 56 C 100 52 108 50 115 50 L 110 62 C 106 58 100 55 95 56 Z"
        fill="#B7A79E" opacity="0.5" />
      <path d="M 155 56 C 150 52 142 50 135 50 L 140 62 C 144 58 150 55 155 56 Z"
        fill="#B7A79E" opacity="0.5" />

      {/* White blaze — inverted V, narrow at top, wider at bottom, solid white */}
      <path d="M 125 47
               L 119 60 L 116 76 L 114 92
               L 116 106 L 120 120
               L 125 126
               L 130 120 L 134 106
               L 136 92 L 134 76 L 131 60
               Z"
        fill="#FDF8F2" stroke="#E8D8C8" strokeWidth="0.8" />
      {/* Blaze inner highlight */}
      <path d="M 125 54 L 121 68 L 119 84 L 121 98 L 124 110 L 125 115 L 126 110 L 129 98 L 131 84 L 129 68 Z"
        fill="#FEFCF8" opacity="0.5" />

      {/* White muzzle + chin — solid white, clear boundary with mask */}
      <path d="M 88 110
               C 88 124 100 138 125 142
               C 150 138 162 124 162 110
               C 155 118 145 122 125 122
               C 105 122 95 118 88 110 Z"
        fill="#FDF8F2" stroke="#E8D8C8" strokeWidth="0.8" />

      {/* Nose — pink triangle */}
      <path d="M 119 128 L 131 128 L 125 133 Z" fill="#E8A0A8" stroke="#D89098" strokeWidth="0.5" />

      {/* Expression layer */}
      {renderExpression({
        mood,
        eyeLX: 102, eyeLY: 108,
        eyeRX: 148, eyeRY: 108,
        eyeR: 13,
        noseX: 125, mouthY: 133,
        eyeColor: '#5AA9E6',
        eyeGlowColor: '#7BC4F0',
        pupilColor: '#2F7CC4',
        mouthColor: '#D4A0A0',
        browColor: '#9C8B84',
      })}

      {/* Whiskers */}
      <path d="M 88 124 Q 72 121 65 119" stroke="#D4C9B8" strokeWidth="1" fill="none" />
      <path d="M 88 130 Q 72 132 65 134" stroke="#D4C9B8" strokeWidth="1" fill="none" />
      <path d="M 162 124 Q 178 121 185 119" stroke="#D4C9B8" strokeWidth="1" fill="none" />
      <path d="M 162 130 Q 178 132 185 134" stroke="#D4C9B8" strokeWidth="1" fill="none" />
    </g>
  );
}

// ============ British Shorthair Cat (蓝蓝) ============
// Q-style: round chubby, gray-blue, copper-gold eyes, bib, short thick tail
function BritishCat({ mood }: { mood: string }) {
  return (
    <g>
      <defs>
        <radialGradient id="britishBody" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#A7B3C4" />
          <stop offset="50%" stopColor="#8C97A8" />
          <stop offset="100%" stopColor="#7C8598" />
        </radialGradient>
        <radialGradient id="britishHead" cx="45%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#A7B3C4" />
          <stop offset="55%" stopColor="#8C97A8" />
          <stop offset="100%" stopColor="#7C8598" />
        </radialGradient>
      </defs>

      {/* Short thick tail — behind body */}
      <path d="M 170 205 C 195 200 205 180 200 160 C 195 150 188 148 185 155 C 188 170 185 185 178 195 C 175 200 172 202 170 205 Z"
        fill="url(#britishBody)" stroke="#6C7588" strokeWidth="1.5" />
      <path d="M 195 160 C 193 155 190 153 187 155 C 190 165 188 178 183 188 C 190 180 195 170 195 160 Z"
        fill="#7C8598" opacity="0.5" />

      {/* Body — round chubby, 3 layers */}
      <path d="M 80 205 C 80 180 88 165 125 165 C 162 165 170 180 170 205 C 170 228 158 248 125 248 C 92 248 80 228 80 205 Z"
        fill="url(#britishBody)" stroke="#6C7588" strokeWidth="1.5" />
      <path d="M 125 180 C 100 180 90 195 90 210 C 90 225 100 240 125 240 L 125 180 Z"
        fill="#7C8598" opacity="0.25" />
      <ellipse cx="118" cy="185" rx="22" ry="12" fill="#A7B3C4" opacity="0.4" />

      {/* Chest bib — lighter */}
      <path d="M 108 168 C 108 175 110 185 125 188 C 140 185 142 175 142 168 C 135 172 115 172 108 168 Z"
        fill="#B8C4D4" opacity="0.6" />

      {/* Front legs — short and thick */}
      <ellipse cx="105" cy="245" rx="12" ry="8" fill="url(#britishBody)" stroke="#6C7588" strokeWidth="1.2" />
      <ellipse cx="145" cy="245" rx="12" ry="8" fill="url(#britishBody)" stroke="#6C7588" strokeWidth="1.2" />
      <ellipse cx="105" cy="247" rx="5" ry="3" fill="#9A6A5A" opacity="0.5" />
      <ellipse cx="145" cy="247" rx="5" ry="3" fill="#9A6A5A" opacity="0.5" />
      <circle cx="101" cy="245" r="1.5" fill="#9A6A5A" opacity="0.4" />
      <circle cx="109" cy="245" r="1.5" fill="#9A6A5A" opacity="0.4" />
      <circle cx="141" cy="245" r="1.5" fill="#9A6A5A" opacity="0.4" />
      <circle cx="149" cy="245" r="1.5" fill="#9A6A5A" opacity="0.4" />

      {/* Ears — small round */}
      <path d="M 82 82 C 80 70 84 60 90 58 C 94 66 96 76 97 82 Z"
        fill="url(#britishHead)" stroke="#6C7588" strokeWidth="1.5" />
      <path d="M 168 82 C 170 70 166 60 160 58 C 156 66 154 76 153 82 Z"
        fill="url(#britishHead)" stroke="#6C7588" strokeWidth="1.5" />
      <path d="M 86 78 C 86 70 88 64 92 62 C 94 68 95 74 95 78 Z"
        fill="#C4A0A0" opacity="0.4" />
      <path d="M 164 78 C 164 70 162 64 158 62 C 156 68 155 74 155 78 Z"
        fill="#C4A0A0" opacity="0.4" />

      {/* Head — very round, Q-style big */}
      <circle cx="125" cy="118" r="58" fill="url(#britishHead)" stroke="#6C7588" strokeWidth="1.5" />
      <ellipse cx="112" cy="98" rx="18" ry="13" fill="#B0BCCE" opacity="0.35" />

      {/* Chubby cheeks — rounder and bigger */}
      <ellipse cx="88" cy="142" rx="22" ry="20" fill="#8C97A8" opacity="0.35" />
      <ellipse cx="162" cy="142" rx="22" ry="20" fill="#8C97A8" opacity="0.35" />
      <circle cx="96" cy="134" r="9" fill="#A7B3C4" opacity="0.25" />
      <circle cx="154" cy="134" r="9" fill="#A7B3C4" opacity="0.25" />
      {/* Cheek fluff highlights */}
      <ellipse cx="90" cy="150" rx="12" ry="8" fill="#7C8598" opacity="0.2" />
      <ellipse cx="160" cy="150" rx="12" ry="8" fill="#7C8598" opacity="0.2" />

      {/* Nose — rose pink, small triangle */}
      <path d="M 120 136 L 130 136 L 125 140 Z" fill="#D4847A" stroke="#C0746A" strokeWidth="0.5" />

      {/* Expression layer */}
      {renderExpression({
        mood,
        eyeLX: 103, eyeLY: 113,
        eyeRX: 147, eyeRY: 113,
        eyeR: 14,
        noseX: 125, mouthY: 140,
        eyeColor: '#F2B450',
        eyeGlowColor: '#FFC860',
        pupilColor: '#2C3E50',
        mouthColor: '#B07870',
        browColor: '#6C7588',
      })}

      {/* Whiskers — short */}
      <path d="M 90 130 Q 78 128 70 126" stroke="#6C7588" strokeWidth="1" fill="none" />
      <path d="M 90 136 Q 78 138 70 140" stroke="#6C7588" strokeWidth="1" fill="none" />
      <path d="M 160 130 Q 172 128 180 126" stroke="#6C7588" strokeWidth="1" fill="none" />
      <path d="M 160 136 Q 172 138 180 140" stroke="#6C7588" strokeWidth="1" fill="none" />
    </g>
  );
}

// ============ Expression / Mood System ============

export function getExpression(pet: Pet): string {
  if (pet.isSick || pet.health < 40) return 'sick';
  if (pet.hunger > 65 || pet.thirst > 65) return 'hungry';
  if (pet.cleanliness < 40) return 'dirty';
  if (pet.happiness >= 80) return 'happy';
  return 'idle';
}

export function getMoodLabel(pet: Pet): string {
  const mood = getExpression(pet);
  const labels: Record<string, string> = {
    sick: '不太舒服',
    hungry: '有点饿',
    dirty: '有点脏',
    happy: '开心',
    idle: '呆呆的',
  };
  return labels[mood] || '呆呆的';
}

export function PetSVG({ pet, size = 250, showAccessories = true }: PetSVGProps) {
  const mood = getExpression(pet);
  return (
    <svg
      viewBox="0 0 250 270"
      width={size}
      height={size * (270 / 250)}
      className="select-none"
    >
      {pet.breed === 'ragdoll' ? <RagdollCat mood={mood} /> : <BritishCat mood={mood} />}
      {showAccessories && (
        <>
          {renderClothes(pet.accessories.clothes)}
          {renderHat(pet.accessories.hat)}
          {renderItem(pet.accessories.item)}
        </>
      )}
    </svg>
  );
}
