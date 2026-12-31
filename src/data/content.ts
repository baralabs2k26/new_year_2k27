import { CHARACTER_2D_ASSETS, type Character2DAsset } from './characterAssets';

export type JourneyStage =
  | 'entry'
  | 'welcome'
  | 'quotes'
  | 'interactive'
  | 'personal'
  | 'wish_creator'
  | 'finale'
  | 'receiver';

export interface QuoteItem {
  id: number;
  text: string;
  chapter: string;
  environmentName: string;
  moodColor: number;
  fogColor: number;
  skyTop: number;
  skyHorizon: number;
  character: Character2DAsset;
  /** Optional second transparent character placed on the opposite side of the pathway */
  companionCharacter?: Character2DAsset;
}

export const LIFE_QUOTES: QuoteItem[] = [
  {
    id: 1,
    text: "Every new beginning comes from another beginning's end.",
    chapter: 'Chapter 1 · Release',
    environmentName: 'Emerald Dawn Gate',
    moodColor: 0x3ec98c,
    fogColor: 0x05090d,
    skyTop: 0x03050a,
    skyHorizon: 0x0c1e22,
    character: CHARACTER_2D_ASSETS.ben_10,
    companionCharacter: CHARACTER_2D_ASSETS.dragon_rider,
  },
  {
    id: 2,
    text: 'Believe in yourself, even when nobody else does.',
    chapter: 'Chapter 2 · Conviction',
    environmentName: 'Lantern Courtyard',
    moodColor: 0xc49538,
    fogColor: 0x0a070d,
    skyTop: 0x040309,
    skyHorizon: 0x1b1124,
    character: CHARACTER_2D_ASSETS.motu_patlu,
  },
  {
    id: 3,
    text: 'Your past is a lesson, not your future.',
    chapter: 'Chapter 3 · Horizon',
    environmentName: 'Sapphire Observatory',
    moodColor: 0x4b87d6,
    fogColor: 0x050914,
    skyTop: 0x03050d,
    skyHorizon: 0x0c1830,
    character: CHARACTER_2D_ASSETS.doraemon_nobita,
  },
  {
    id: 4,
    text: "Don't wait for the perfect moment. Create it.",
    chapter: 'Chapter 4 · Spark',
    environmentName: 'Amber Carnival',
    moodColor: 0xd98032,
    fogColor: 0x0e0807,
    skyTop: 0x060406,
    skyHorizon: 0x24120c,
    character: CHARACTER_2D_ASSETS.shinchan,
  },
  {
    id: 5,
    text: 'Small steps every day lead to big changes.',
    chapter: 'Chapter 5 · Rhythm',
    environmentName: 'Jade Sanctuary',
    moodColor: 0x4db899,
    fogColor: 0x050c0d,
    skyTop: 0x030709,
    skyHorizon: 0x0c1e20,
    character: CHARACTER_2D_ASSETS.ninja_hattori_group,
  },
  {
    id: 6,
    text: 'Be stronger than your excuses.',
    chapter: 'Chapter 6 · Resolve',
    environmentName: 'Rose Twilight Walk',
    moodColor: 0xc86480,
    fogColor: 0x0d0710,
    skyTop: 0x06040a,
    skyHorizon: 0x22101f,
    character: CHARACTER_2D_ASSETS.tom_jerry,
  },
  {
    id: 7,
    text: 'Your dreams are worth fighting for.',
    chapter: 'Chapter 7 · Ambition',
    environmentName: 'Gilded Ascent',
    moodColor: 0xc99c3c,
    fogColor: 0x0b080a,
    skyTop: 0x050408,
    skyHorizon: 0x1f1610,
    character: CHARACTER_2D_ASSETS.bernard_bear,
  },
  {
    id: 8,
    text: 'Make 2027 the year you become the person you always wanted to be.',
    chapter: 'Chapter 8 · Becoming',
    environmentName: 'Golden Celebration Plaza',
    moodColor: 0xdab65a,
    fogColor: 0x070812,
    skyTop: 0x04050c,
    skyHorizon: 0x1a1728,
    character: CHARACTER_2D_ASSETS.penguins_madagascar,
  },
];

export const SURPRISE_MESSAGES: string[] = [
  'Something extraordinary is quietly making its way to you in 2027. Stay open, stay brave, and keep showing up.',
  'The discipline you build on ordinary Tuesdays becomes the triumph everyone celebrates next December.',
  'You have already survived every hard day that once felt impossible. Walk into 2027 knowing your strength.',
  'Your quietest effort this year may open the loudest door of your lifetime.',
  'Choose wonder over worry, action over hesitation, and kindness over pride in every month of 2027.',
  'You are not behind. You are arriving right on time for the chapter written with your name on it.',
];

export const ORB_WISHES: string[] = [
  'May your mornings feel unhurried and your nights feel deeply peaceful.',
  'May the courage you lend to others return to you tenfold.',
  'May an unexpected friendship brighten your ordinary days this year.',
  'May every door meant for you swing open effortlessly in 2027.',
  'May your health flourish, your laughter echo louder, and your heart stay light.',
  'May the craft you love reward you with pride, purpose, and joy.',
  'May you find gratitude in the pause between one dream and the next.',
];

export const JOURNEY_STEPS: { id: JourneyStage; label: string }[] = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'quotes', label: 'Quotes' },
  { id: 'interactive', label: 'Explore' },
  { id: 'personal', label: 'Letter' },
  { id: 'wish_creator', label: 'Wishes' },
  { id: 'finale', label: 'Finale' },
];
