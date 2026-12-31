export type CharacterAssetId =
  | 'ben_10'
  | 'dragon_rider'
  | 'motu_patlu'
  | 'doraemon_nobita'
  | 'shinchan'
  | 'ninja_hattori_group'
  | 'hattori_teacher'
  | 'tom_jerry'
  | 'bernard_bear'
  | 'penguins_madagascar';

export interface Character2DAsset {
  id: CharacterAssetId;
  name: string;
  /** Transparent PNG cutout path (null when awaiting a clean background upload) */
  imageSrc: string | null;
  alt: string;
  greeting: string;
  side: 'left' | 'right';
  /** Natural pixel width of transparent cutout (exact aspect preserved in 3D & 2D) */
  naturalWidth: number;
  /** Natural pixel height of transparent cutout (exact aspect preserved in 3D & 2D) */
  naturalHeight: number;
  /** Desired height in meters when standing beside the 3D journey pathway */
  worldHeight: number;
  /** Lateral offset magnitude (meters from pathway center X = 0) */
  pathwayOffsetX: number;
  /** Optional Z adjustment relative to the quote arch + 2.5m anchor */
  pathwayOffsetZ?: number;
  /** Max mobile portrait width cap */
  mobileWidthClass: string;
  /** Optional subtle floating motion profile for airborne/wide creatures */
  isWideGroup?: boolean;
  /** Set when an uploaded image has a complex background that cannot be cleanly removed */
  pendingCleanCutout?: boolean;
}

/**
 * Maintainable transparent 2D character asset collection placed directly along
 * both sides of the 8-quote journey pathway inside the 3D environment.
 *
 * All cutouts in /public/assets/characters/ are exact extractions from the
 * user's original uploads with transparent RGBA backgrounds and zero redesigns.
 */
export const CHARACTER_2D_ASSETS: Record<CharacterAssetId, Character2DAsset> = {
  ben_10: {
    id: 'ben_10',
    name: 'Ben 10',
    imageSrc: '/assets/characters/ben_10.png',
    alt: 'Ben 10 standing with arms crossed wearing his green cargo pants and Omnitrix',
    greeting: 'Hi! It’s hero time — let’s own 2027!',
    side: 'left',
    naturalWidth: 562,
    naturalHeight: 1409,
    worldHeight: 3.3,
    pathwayOffsetX: 3.9,
    mobileWidthClass: 'max-w-[104px]',
  },
  dragon_rider: {
    id: 'dragon_rider',
    name: 'Dragon Rider',
    imageSrc: '/assets/characters/dragon_rider.png',
    alt: 'Armored rider atop a black and gold winged dragon charging forward',
    greeting: 'Hi! Ride boldly into your new chapter!',
    side: 'right',
    naturalWidth: 597,
    naturalHeight: 302,
    worldHeight: 1.9,
    pathwayOffsetX: 4.95,
    pathwayOffsetZ: -0.4,
    mobileWidthClass: 'max-w-[196px]',
    isWideGroup: true,
  },
  motu_patlu: {
    id: 'motu_patlu',
    name: 'Motu & Patlu',
    imageSrc: '/assets/characters/motu_patlu.png',
    alt: 'Motu and Patlu smiling together with arms around each other',
    greeting: 'Hi! Believe big — we are cheering for you!',
    side: 'right',
    naturalWidth: 306,
    naturalHeight: 395,
    worldHeight: 2.85,
    pathwayOffsetX: 4.0,
    mobileWidthClass: 'max-w-[148px]',
  },
  doraemon_nobita: {
    id: 'doraemon_nobita',
    name: 'Doraemon & Nobita',
    imageSrc: '/assets/characters/doraemon_nobita.png',
    alt: 'Doraemon and Nobita dressed as cowboy adventurers',
    greeting: 'Hi! Your brightest future starts ahead!',
    side: 'left',
    naturalWidth: 692,
    naturalHeight: 835,
    worldHeight: 2.95,
    pathwayOffsetX: 4.05,
    mobileWidthClass: 'max-w-[154px]',
  },
  shinchan: {
    id: 'shinchan',
    name: 'Shinchan',
    imageSrc: '/assets/characters/shinchan.png',
    alt: 'Shinchan jumping playfully in a red shirt and yellow shorts',
    greeting: 'Hi! Let’s make every moment awesome!',
    side: 'right',
    naturalWidth: 306,
    naturalHeight: 342,
    worldHeight: 2.5,
    pathwayOffsetX: 3.95,
    mobileWidthClass: 'max-w-[146px]',
  },
  ninja_hattori_group: {
    id: 'ninja_hattori_group',
    name: 'Ninja Hattori & Friends',
    imageSrc: '/assets/characters/ninja_hattori_group.png',
    alt: 'Ninja Hattori, Shinzo, Kenichi, Yumeko, Shishimaru, Kagechiyo, Kemumaki, Mom, Dad, and Teacher standing together',
    greeting: 'Hi! Steady steps build true strength!',
    side: 'left',
    naturalWidth: 1210,
    naturalHeight: 651,
    worldHeight: 1.98,
    pathwayOffsetX: 4.9,
    pathwayOffsetZ: -0.5,
    mobileWidthClass: 'max-w-[235px]',
    isWideGroup: true,
  },
  /** Standalone extracted asset from the Ninja Hattori group upload */
  hattori_teacher: {
    id: 'hattori_teacher',
    name: 'Koike-san',
    imageSrc: '/assets/characters/hattori_teacher.png',
    alt: 'Teacher Koike-san standing in a blue shirt, dark pants, and sandals',
    greeting: 'Hi! Keep learning and shining in 2027!',
    side: 'right',
    naturalWidth: 210,
    naturalHeight: 556,
    worldHeight: 2.85,
    pathwayOffsetX: 4.0,
    mobileWidthClass: 'max-w-[92px]',
  },
  tom_jerry: {
    id: 'tom_jerry',
    name: 'Tom & Jerry',
    imageSrc: '/assets/characters/tom_jerry.png',
    alt: 'Tom holding a flower bouquet with Jerry holding a heart lollipop',
    greeting: 'Hi! Stay playful, bold, and unstoppable!',
    side: 'right',
    naturalWidth: 301,
    naturalHeight: 295,
    worldHeight: 2.65,
    pathwayOffsetX: 4.1,
    mobileWidthClass: 'max-w-[162px]',
  },
  bernard_bear: {
    id: 'bernard_bear',
    name: 'Bernard Bear',
    imageSrc: '/assets/characters/bernard_bear.png',
    alt: 'Bernard Bear holding up a green striped fish',
    greeting: 'Hi! Never give up on your biggest dreams!',
    side: 'left',
    naturalWidth: 207,
    naturalHeight: 287,
    worldHeight: 2.8,
    pathwayOffsetX: 3.95,
    mobileWidthClass: 'max-w-[136px]',
  },
  penguins_madagascar: {
    id: 'penguins_madagascar',
    name: 'Penguins of Madagascar',
    imageSrc: '/assets/characters/penguins_madagascar.png',
    alt: 'Four Penguins of Madagascar posing together',
    greeting: 'Hi! Happy 2027 — this is your year!',
    side: 'right',
    naturalWidth: 968,
    naturalHeight: 1054,
    worldHeight: 2.95,
    pathwayOffsetX: 4.15,
    mobileWidthClass: 'max-w-[172px]',
  },
};
