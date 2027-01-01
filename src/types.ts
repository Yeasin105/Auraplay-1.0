export type RepeatMode = 'off' | 'all' | 'one';

export type AppTab = 'player' | 'audio' | 'video' | 'customize';

export type SortMode = 'newest' | 'name' | 'duration';

export type VisualizerColorMode = 'dual' | 'accent' | 'aurora' | 'pearl' | 'sunset' | 'ice';

export type ThemeMode = 'dark' | 'light';

export type SeekbarStyleId =
  | 'glass-pill'
  | 'soft-wave'
  | 'neon-laser'
  | 'analog-tape'
  | 'double-rail'
  | 'eq-bar'
  | 'vinyl-groove'
  | 'heart-trail'
  | 'stardust'
  | 'music-note'
  | 'dash-line'
  | 'bead-chain'
  | 'rocket-arrow'
  | 'moonlight'
  | 'diamond-prism'
  | 'jelly-drop'
  | 'slim-crystal'
  | 'rainbow-aurora'
  | 'dot-matrix'
  | 'spring-wire';

export type VisualizerStyle =
  | 'caps'
  | 'bars'
  | 'mirror-bars'
  | 'wave'
  | 'aurora-ribbon'
  | 'double-helix'
  | 'spectrum-hill'
  | 'equalizer-dots'
  | 'particles'
  | 'orb-pulse'
  | 'neon-thread'
  | 'sound-arc'
  | 'minimal-pulse'
  | 'glow'
  | 'ring'
  | 'petal-aura'
  | 'comet-trail'
  | 'prism-bars'
  | 'radial-wave'
  | 'none';

export type ArtShapeId =
  | 'squircle'
  | 'vinyl'
  | 'capsule'
  | 'cinema'
  | 'diamond'
  | 'hexagon'
  | 'octagon'
  | 'arch'
  | 'petal'
  | 'shield'
  | 'polaroid'
  | 'cut-corner'
  | 'soft-box'
  | 'tall-pill'
  | 'tilted'
  | 'ring-frame'
  | 'star-cut'
  | 'liquid-blob'
  | 'ticket'
  | 'minimal';

export interface AccentPalette {
  id: string;
  name: string;
  primary: string;
  strong: string;
  secondary: string;
  soft: string;
  glow: string;
}

export interface BackgroundMood {
  id: string;
  name: string;
  base: string;
  lightBase: string;
  mesh1: string;
  mesh2: string;
  mesh3: string;
}

export interface EqPreset {
  id: string;
  name: string;
  gains: number[];
  bass?: number;
  surround?: number;
}

export interface ArtShapeDef {
  id: ArtShapeId;
  name: string;
  className: string;
  style?: Record<string, string>;
}

// 1. 20 ACCENT THEMES
export const ACCENT_PALETTES: AccentPalette[] = [
  { id: 'aurora-cyan', name: 'অরোরা সায়ান', primary: '#38BDF8', strong: '#0EA5E9', secondary: '#818CF8', soft: 'rgba(56,189,248,0.22)', glow: 'rgba(56,189,248,0.52)' },
  { id: 'champagne-gold', name: 'শ্যাম্পেন গোল্ড', primary: '#F5C469', strong: '#D99B38', secondary: '#FB923C', soft: 'rgba(245,196,105,0.22)', glow: 'rgba(245,196,105,0.52)' },
  { id: 'indigo-violet', name: 'ইন্ডিগো ভায়োলেট', primary: '#818CF8', strong: '#6366F1', secondary: '#C084FC', soft: 'rgba(129,140,248,0.22)', glow: 'rgba(129,140,248,0.52)' },
  { id: 'emerald-pulse', name: 'এমেরাল্ড পালস', primary: '#34D399', strong: '#10B981', secondary: '#22D3EE', soft: 'rgba(52,211,153,0.22)', glow: 'rgba(52,211,153,0.5)' },
  { id: 'coral-rose', name: 'কোরাল রোজ', primary: '#FB7185', strong: '#F43F5E', secondary: '#FB923C', soft: 'rgba(251,113,133,0.22)', glow: 'rgba(251,113,133,0.52)' },
  { id: 'ice-silver', name: 'আইস সিলভার', primary: '#E2E8F0', strong: '#CBD5E1', secondary: '#38BDF8', soft: 'rgba(226,232,240,0.2)', glow: 'rgba(226,232,240,0.44)' },
  { id: 'sunset-peach', name: 'সানসেট পিচ', primary: '#FDBA74', strong: '#F97316', secondary: '#F472B6', soft: 'rgba(253,186,116,0.22)', glow: 'rgba(253,186,116,0.52)' },
  { id: 'arctic-mint', name: 'আর্কটিক মিন্ট', primary: '#5EEAD4', strong: '#14B8A6', secondary: '#60A5FA', soft: 'rgba(94,234,212,0.22)', glow: 'rgba(94,234,212,0.5)' },
  { id: 'royal-crimson', name: 'রয়্যাল ক্রিমসন', primary: '#F87171', strong: '#DC2626', secondary: '#EC4899', soft: 'rgba(248,113,113,0.22)', glow: 'rgba(248,113,113,0.5)' },
  { id: 'electric-lime', name: 'ইলেকট্রিক লাইম', primary: '#A3E635', strong: '#84CC16', secondary: '#22D3EE', soft: 'rgba(163,230,53,0.22)', glow: 'rgba(163,230,53,0.48)' },
  { id: 'cobalt-sky', name: 'কোবাল্ট স্কাই', primary: '#60A5FA', strong: '#2563EB', secondary: '#38BDF8', soft: 'rgba(96,165,250,0.22)', glow: 'rgba(96,165,250,0.52)' },
  { id: 'neon-berry', name: 'নিয়ন বেরি', primary: '#F472B6', strong: '#DB2777', secondary: '#A855F7', soft: 'rgba(244,114,182,0.22)', glow: 'rgba(244,114,182,0.52)' },
  { id: 'cyber-cyan', name: 'সাইবার সায়ান', primary: '#22D3EE', strong: '#06B6D4', secondary: '#C084FC', soft: 'rgba(34,211,238,0.22)', glow: 'rgba(34,211,238,0.52)' },
  { id: 'amber-honey', name: 'অ্যাম্বার হানি', primary: '#FBBF24', strong: '#D97706', secondary: '#F43F5E', soft: 'rgba(251,191,36,0.22)', glow: 'rgba(251,191,36,0.52)' },
  { id: 'sakura-pink', name: 'সাকুরা পিংক', primary: '#F9A8D4', strong: '#EC4899', secondary: '#DDD6FE', soft: 'rgba(249,168,212,0.22)', glow: 'rgba(249,168,212,0.5)' },
  { id: 'lavender-glow', name: 'ল্যাভেন্ডার', primary: '#C4B5FD', strong: '#8B5CF6', secondary: '#F472B6', soft: 'rgba(196,181,253,0.22)', glow: 'rgba(196,181,253,0.52)' },
  { id: 'teal-lagoon', name: 'টিল ল্যাগুন', primary: '#2DD4BF', strong: '#0D9488', secondary: '#3B82F6', soft: 'rgba(45,212,191,0.22)', glow: 'rgba(45,212,191,0.5)' },
  { id: 'jade-leaf', name: 'জেড লিফ', primary: '#4ADE80', strong: '#16A34A', secondary: '#5EEAD4', soft: 'rgba(74,222,128,0.22)', glow: 'rgba(74,222,128,0.48)' },
  { id: 'magenta-aura', name: 'ম্যাজেন্টা ওরা', primary: '#E879F9', strong: '#C026D3', secondary: '#38BDF8', soft: 'rgba(232,121,249,0.22)', glow: 'rgba(232,121,249,0.52)' },
  { id: 'pearl-white', name: 'পার্ল হোয়াইট', primary: '#F8FAFC', strong: '#CBD5E1', secondary: '#94A3B8', soft: 'rgba(248,250,252,0.2)', glow: 'rgba(248,250,252,0.42)' },
];

// 2. 20 BACKGROUND MOODS
export const BACKGROUND_MOODS: BackgroundMood[] = [
  { id: 'obsidian-aurora', name: 'অবসিডিয়ান অরোরা', base: '#060913', lightBase: '#E9F0F8', mesh1: 'rgba(56,189,248,0.38)', mesh2: 'rgba(99,102,241,0.34)', mesh3: 'rgba(245,196,105,0.24)' },
  { id: 'velvet-midnight', name: 'ভেলভেট মিডনাইট', base: '#0A0716', lightBase: '#EEEAF8', mesh1: 'rgba(139,92,246,0.42)', mesh2: 'rgba(236,72,153,0.28)', mesh3: 'rgba(56,189,248,0.22)' },
  { id: 'pure-amoled', name: 'পিওর অ্যামোলেড', base: '#000000', lightBase: '#F6F7F9', mesh1: 'rgba(56,189,248,0.16)', mesh2: 'rgba(99,102,241,0.14)', mesh3: 'rgba(245,196,105,0.1)' },
  { id: 'deep-ocean', name: 'ডিপ ওশান', base: '#031018', lightBase: '#E5F4F8', mesh1: 'rgba(6,182,212,0.4)', mesh2: 'rgba(37,99,235,0.34)', mesh3: 'rgba(45,212,191,0.24)' },
  { id: 'midnight-cherry', name: 'মিডনাইট চেরি', base: '#14060B', lightBase: '#F9EAF0', mesh1: 'rgba(244,63,94,0.38)', mesh2: 'rgba(190,24,93,0.32)', mesh3: 'rgba(251,146,60,0.22)' },
  { id: 'cosmic-forest', name: 'কসমিক ফরেস্ট', base: '#04120C', lightBase: '#E7F5EE', mesh1: 'rgba(16,185,129,0.38)', mesh2: 'rgba(13,148,136,0.3)', mesh3: 'rgba(163,230,53,0.18)' },
  { id: 'golden-dusk', name: 'গোল্ডেন ডাস্ক', base: '#120C05', lightBase: '#FAF2E6', mesh1: 'rgba(245,158,11,0.38)', mesh2: 'rgba(234,88,12,0.28)', mesh3: 'rgba(250,204,21,0.18)' },
  { id: 'northern-sky', name: 'নর্দার্ন স্কাই', base: '#040F17', lightBase: '#E8F3FA', mesh1: 'rgba(45,212,191,0.36)', mesh2: 'rgba(168,85,247,0.32)', mesh3: 'rgba(56,189,248,0.26)' },
  { id: 'royal-plum', name: 'রয়্যাল প্লাম', base: '#100616', lightBase: '#F3EAF8', mesh1: 'rgba(192,38,211,0.34)', mesh2: 'rgba(79,70,229,0.34)', mesh3: 'rgba(244,114,182,0.22)' },
  { id: 'steel-frost', name: 'স্টিল ফ্রস্ট', base: '#0B1018', lightBase: '#EBF0F5', mesh1: 'rgba(148,163,184,0.3)', mesh2: 'rgba(56,189,248,0.22)', mesh3: 'rgba(226,232,240,0.18)' },
  { id: 'aurora-rose', name: 'অরোরা রোজ', base: '#130712', lightBase: '#FAEAF5', mesh1: 'rgba(236,72,153,0.38)', mesh2: 'rgba(139,92,246,0.3)', mesh3: 'rgba(251,191,36,0.18)' },
  { id: 'cyber-grid', name: 'সাইবার গ্রিড', base: '#050814', lightBase: '#E7ECFA', mesh1: 'rgba(34,211,238,0.36)', mesh2: 'rgba(236,72,153,0.3)', mesh3: 'rgba(99,102,241,0.28)' },
  { id: 'warm-espresso', name: 'ওয়ার্ম এস্প্রেসো', base: '#120C0A', lightBase: '#F5EFEA', mesh1: 'rgba(217,119,6,0.32)', mesh2: 'rgba(180,83,9,0.26)', mesh3: 'rgba(253,186,116,0.2)' },
  { id: 'neon-lagoon', name: 'নিয়ন ল্যাগুন', base: '#041214', lightBase: '#E5F7F8', mesh1: 'rgba(6,182,212,0.42)', mesh2: 'rgba(16,185,129,0.3)', mesh3: 'rgba(59,130,246,0.22)' },
  { id: 'sunset-coral', name: 'সানসেট কোরাল', base: '#160908', lightBase: '#FBEEEB', mesh1: 'rgba(249,115,22,0.38)', mesh2: 'rgba(244,63,94,0.32)', mesh3: 'rgba(168,85,247,0.2)' },
  { id: 'starlight-blue', name: 'স্টারলাইট ব্লু', base: '#060C1E', lightBase: '#E8EEFA', mesh1: 'rgba(59,130,246,0.42)', mesh2: 'rgba(129,140,248,0.32)', mesh3: 'rgba(186,230,253,0.2)' },
  { id: 'emerald-night', name: 'এমেরাল্ড নাইট', base: '#03130F', lightBase: '#E6F6F1', mesh1: 'rgba(5,150,105,0.4)', mesh2: 'rgba(20,184,166,0.3)', mesh3: 'rgba(74,222,128,0.2)' },
  { id: 'velvet-wine', name: 'ভেলভেট ওয়াইন', base: '#15060C', lightBase: '#F7E9EE', mesh1: 'rgba(190,18,60,0.38)', mesh2: 'rgba(136,19,55,0.34)', mesh3: 'rgba(251,113,133,0.2)' },
  { id: 'indigo-mist', name: 'ইন্ডিগো মিস্ট', base: '#080A1C', lightBase: '#EBEEFA', mesh1: 'rgba(79,70,229,0.4)', mesh2: 'rgba(14,165,233,0.28)', mesh3: 'rgba(192,132,252,0.24)' },
  { id: 'arctic-pearl', name: 'আর্কটিক পার্ল', base: '#0A0F14', lightBase: '#F0F4F8', mesh1: 'rgba(125,211,252,0.34)', mesh2: 'rgba(226,232,240,0.24)', mesh3: 'rgba(99,102,241,0.22)' },
];

// 3. 20 ANALOG & JELLY SEEKBAR / MUSIC STICK STYLES
export const SEEKBAR_STYLES: Array<{ id: SeekbarStyleId; name: string }> = [
  { id: 'glass-pill', name: 'গ্লাস পিল' },
  { id: 'soft-wave', name: 'স্নিগ্ধ ঢেউ' },
  { id: 'neon-laser', name: 'নিয়ন লেজার' },
  { id: 'analog-tape', name: 'অ্যানালগ টেপ' },
  { id: 'double-rail', name: 'ডাবল রেল' },
  { id: 'eq-bar', name: 'ইকুয়ালাইজার বার' },
  { id: 'vinyl-groove', name: 'ভিনাইল গ্রুভ' },
  { id: 'heart-trail', name: 'হার্ট ট্রেল' },
  { id: 'stardust', name: 'স্টারডাস্ট' },
  { id: 'music-note', name: 'সুরের নোট' },
  { id: 'dash-line', name: 'ড্যাশ লাইন' },
  { id: 'bead-chain', name: 'বিড চেইন' },
  { id: 'rocket-arrow', name: 'রকেট তীর' },
  { id: 'moonlight', name: 'চাঁদের আলো' },
  { id: 'diamond-prism', name: 'ডায়মন্ড প্রিজম' },
  { id: 'jelly-drop', name: 'জেলি ড্রপ' },
  { id: 'slim-crystal', name: 'স্লিম ক্রিস্টাল' },
  { id: 'rainbow-aurora', name: 'রেইনবো অরোরা' },
  { id: 'dot-matrix', name: 'ডট ম্যাট্রিক্স' },
  { id: 'spring-wire', name: 'স্প্রিং ওয়ার' },
];

// 4. 20 LIVE VISUALIZER / AURA STYLES
export const VISUALIZER_STYLE_LIST: Array<{ id: VisualizerStyle; label: string; isRing?: boolean }> = [
  { id: 'wave', label: 'ওয়েভ' },
  { id: 'bars', label: 'বারস' },
  { id: 'mirror-bars', label: 'মিরর বার' },
  { id: 'ring', label: 'অরবিট রিং', isRing: true },
  { id: 'glow', label: 'পালস গ্লো' },
  { id: 'caps', label: 'ক্যাপ স্টিক' },
  { id: 'aurora-ribbon', label: 'অরোরা রিবন' },
  { id: 'double-helix', label: 'ডিএনএ ওয়েভ' },
  { id: 'spectrum-hill', label: 'স্পেকট্রাম হিল' },
  { id: 'equalizer-dots', label: 'ডট ম্যাট্রিক্স' },
  { id: 'particles', label: 'স্টার ডাস্ট' },
  { id: 'orb-pulse', label: 'লিকুইড অরব' },
  { id: 'neon-thread', label: 'ফ্লুইড থ্রেড' },
  { id: 'sound-arc', label: 'সাউন্ড আর্ক' },
  { id: 'minimal-pulse', label: 'পালস লাইন' },
  { id: 'petal-aura', label: 'লোটাস ওরা', isRing: true },
  { id: 'comet-trail', label: 'কমেট ট্রেইল' },
  { id: 'prism-bars', label: 'প্রিজম বার' },
  { id: 'radial-wave', label: 'রেডিয়াল ওয়েভ', isRing: true },
  { id: 'none', label: 'বন্ধ' },
];

// 5. 20 ALBUM ART SHAPES
export const ART_SHAPES: ArtShapeDef[] = [
  { id: 'squircle', name: 'স্কোয়ার্কল', className: 'rounded-[36px]' },
  { id: 'vinyl', name: 'ভিনাইল গোল', className: 'rounded-full' },
  { id: 'capsule', name: 'ক্যাপসুল', className: 'rounded-[999px] scale-x-90' },
  { id: 'cinema', name: 'সিনেমা', className: 'aspect-video rounded-[22px] w-full max-w-[300px] !h-auto' },
  { id: 'diamond', name: 'ডায়মন্ড কাট', className: 'rounded-[28px]', style: { clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' } },
  { id: 'hexagon', name: 'হেক্সাগন', className: '', style: { clipPath: 'polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)' } },
  { id: 'octagon', name: 'অক্টাগন', className: '', style: { clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)' } },
  { id: 'arch', name: 'রয়্যাল আর্চ', className: 'rounded-t-[999px] rounded-b-[20px]' },
  { id: 'petal', name: 'পাপড়ি ফ্রেম', className: 'rounded-tl-[72px] rounded-br-[72px] rounded-tr-[16px] rounded-bl-[16px]' },
  { id: 'shield', name: 'শিল্ড', className: 'rounded-t-[24px] rounded-b-[999px]' },
  { id: 'polaroid', name: 'পোলারয়েড', className: 'rounded-[18px] p-2.5 pb-6 bg-white/15' },
  { id: 'cut-corner', name: 'কাট কর্নার', className: '', style: { clipPath: 'polygon(14% 0%, 100% 0%, 100% 86%, 86% 100%, 0% 100%, 0% 14%)' } },
  { id: 'soft-box', name: 'সফট বক্স', className: 'rounded-[18px]' },
  { id: 'tall-pill', name: 'টল পিল', className: 'rounded-[999px] !w-44 sm:!w-48' },
  { id: 'tilted', name: 'টিল্ট কার্ড', className: 'rounded-[32px] -rotate-3' },
  { id: 'ring-frame', name: 'ডাবল রিং', className: 'rounded-full p-2 ring-2 ring-[var(--accent)]/60 ring-offset-2 ring-offset-transparent' },
  { id: 'star-cut', name: 'স্টার ব্যাজ', className: '', style: { clipPath: 'polygon(50% 0%, 64% 18%, 88% 12%, 82% 36%, 100% 50%, 82% 64%, 88% 88%, 64% 82%, 50% 100%, 36% 82%, 12% 88%, 18% 64%, 0% 50%, 18% 36%, 12% 12%, 36% 18%)' } },
  { id: 'liquid-blob', name: 'লিকুইড ব্লব', className: '', style: { borderRadius: '60% 40% 55% 45% / 45% 58% 42% 55%' } },
  { id: 'ticket', name: 'টিকেট ফ্রেম', className: 'rounded-[24px] ring-2 ring-dashed ring-white/35' },
  { id: 'minimal', name: 'মিনিমাল ফ্ল্যাট', className: 'rounded-[10px]' },
];

// 6. 20 EQUALIZER PRESETS
export const EQ_PRESETS: EqPreset[] = [
  { id: 'flat', name: 'নরমাল', gains: [0, 0, 0, 0, 0], bass: 0, surround: 0 },
  { id: 'bass-boost', name: 'বেজ বুস্ট', gains: [8, 5, 0, -1, 1], bass: 8, surround: 25 },
  { id: 'vocal', name: 'ভোকাল', gains: [-2, 1, 6, 5, 1], bass: 1, surround: 20 },
  { id: 'cinema', name: 'সিনেমা', gains: [5, 3, 1, 4, 5], bass: 6, surround: 70 },
  { id: 'night', name: 'নাইট মোড', gains: [3, 1, -2, -4, -3], bass: 3, surround: 15 },
  { id: 'electronic', name: 'ইলেকট্রনিক', gains: [7, 4, -1, 4, 7], bass: 7, surround: 55 },
  { id: 'acoustic', name: 'অ্যাকোস্টিক', gains: [3, 2, 1, 3, 3], bass: 2, surround: 30 },
  { id: 'deep-bass', name: 'ডিপ বেজ', gains: [10, 6, -1, -2, 0], bass: 11, surround: 20 },
  { id: 'rock', name: 'রক', gains: [5, 3, -1, 4, 6], bass: 5, surround: 40 },
  { id: 'pop', name: 'পপ', gains: [-1, 3, 5, 3, -1], bass: 3, surround: 30 },
  { id: 'jazz', name: 'জ্যাজ', gains: [3, 2, -1, 2, 4], bass: 3, surround: 45 },
  { id: 'classical', name: 'ক্লাসিক্যাল', gains: [4, 2, -1, 3, 5], bass: 2, surround: 60 },
  { id: 'hiphop', name: 'হিপ-হপ', gains: [7, 4, 0, 2, 3], bass: 9, surround: 35 },
  { id: 'lofi', name: 'লো-ফাই', gains: [4, 2, 0, -3, -5], bass: 4, surround: 50 },
  { id: 'podcast', name: 'পডকাস্ট', gains: [-4, 0, 6, 4, -2], bass: 0, surround: 10 },
  { id: 'bright', name: 'ক্রিস্টাল', gains: [-1, 0, 2, 6, 8], bass: 0, surround: 40 },
  { id: 'concert', name: 'কনসার্ট হল', gains: [4, 2, 2, 4, 5], bass: 5, surround: 85 },
  { id: 'party', name: 'পার্টি', gains: [8, 5, 1, 5, 6], bass: 9, surround: 65 },
  { id: 'warm', name: 'ওয়ার্ম টিউব', gains: [4, 3, 2, 0, -2], bass: 4, surround: 25 },
  { id: 'studio', name: 'স্টুডিও রেফারেন্স', gains: [1, 0, 1, 2, 1], bass: 1, surround: 15 },
];

export const EQ_FREQUENCIES = [
  { frequency: 60, label: '60Hz' },
  { frequency: 230, label: '230Hz' },
  { frequency: 910, label: '910Hz' },
  { frequency: 3600, label: '3.6kHz' },
  { frequency: 14000, label: '14kHz' },
];

export interface CustomizationSettings {
  themeMode: ThemeMode;
  accentId: string;
  moodId: string;
  glassBlur: number; // 0 - 36 px (default light for perf)
  glassOpacity: number; // 15 - 96 (%)
  auroraGlow: number; // 0 - 100 (%)
  cardRadius: number; // 16 - 36 px
  jellyPercent: number; // 0 - 100 (%)
  artShape: ArtShapeId;
  vinylRotate: boolean;
  seekbarStyle: SeekbarStyleId;
  visualizerStyle: VisualizerStyle;
  visualizerColor: VisualizerColorMode;
  stickCount: number; // 16 - 64
  stickHeight: number; // 36 - 96 (px)
  stickThickness: number; // 2 - 8 (px)
  stickRoundness: number; // 0 - 100 (%)
  stickSpeed: number; // 0.4 - 2.2
  stickGlow: boolean;
  stickGlowIntensity: number; // 0 - 24 (px)
  wakeLockEnabled: boolean;
  screenOffPlayback: boolean;
  sleepFadeOut: boolean;
}

export const DEFAULT_CUSTOMIZATION: CustomizationSettings = {
  themeMode: 'dark',
  accentId: 'aurora-cyan',
  moodId: 'obsidian-aurora',
  glassBlur: 12,
  glassOpacity: 24,
  auroraGlow: 80,
  cardRadius: 28,
  jellyPercent: 75,
  artShape: 'squircle',
  vinylRotate: true,
  seekbarStyle: 'glass-pill',
  visualizerStyle: 'wave',
  visualizerColor: 'dual',
  stickCount: 36,
  stickHeight: 56,
  stickThickness: 4,
  stickRoundness: 100,
  stickSpeed: 1,
  stickGlow: true,
  stickGlowIntensity: 12,
  wakeLockEnabled: false,
  screenOffPlayback: true,
  sleepFadeOut: true,
};

export type NotificationLayoutStyle = 'standard' | 'custom';

export interface NotificationSettings {
  layoutStyle: NotificationLayoutStyle;
  accentHex: string;
  showShuffle: boolean;
  showRepeat: boolean;
  showFavorite: boolean;
  showRewind10: boolean;
  showForward10: boolean;
  showClose: boolean;
  showAlbumArt: boolean;
  showArtist: boolean;
  keepWhenPaused: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  layoutStyle: 'standard',
  accentHex: '#38BDF8',
  showShuffle: true,
  showRepeat: true,
  showFavorite: true,
  showRewind10: false,
  showForward10: false,
  showClose: true,
  showAlbumArt: true,
  showArtist: true,
  keepWhenPaused: true,
};

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  favorite: boolean;
  source: 'local' | 'demo' | 'device';
  mediaKind: 'audio' | 'video';
  addedAt: number;
  lastPlayedAt?: number;
  mimeType?: string;
  sizeBytes?: number;
  demoKey?: 'morning' | 'rain' | 'flute';
  uri?: string;
  artworkUri?: string;
}

export const COVER_ART_URL = '/src/assets/images/aura_play_default_art_1798747146206.jpg';
export const APP_ICON_URL = '/src/assets/images/aura_play_orb_icon_1798747143906.jpg';
