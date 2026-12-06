#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataPath = join(__dirname, '..', 'src', 'data', 'questions.json');

const existing = JSON.parse(readFileSync(dataPath, 'utf8'));

// New categories with their questions
const newCategoryDefs = [
  {
    id: 'dream_food',
    name: 'Dream Food',
    emoji: '🍕',
    questions: [
      'PIZZA', 'SUSHI', 'BURGER', 'TACO', 'PASTA',
      'BREAKFAST', 'SMOOTHIE', 'BBQ', 'SANDWICH', 'RAMEN'
    ]
  },
  {
    id: 'dream_house',
    name: 'Dream House',
    emoji: '🏠',
    questions: [
      'MANSION', 'POOL HOUSE', 'PENTHOUSE', 'COTTAGE', 'BEACH HOUSE',
      'SMART HOME', 'GARDEN', 'KITCHEN', 'BATHROOM', 'LIVING ROOM'
    ]
  },
  {
    id: 'dream_sport',
    name: 'Dream Sport',
    emoji: '⚽',
    questions: [
      'SOCCER BALL', 'BASKETBALL COURT', 'SKATEBOARD', 'SURFBOARD', 'BIKE',
      'TENNIS RACKET', 'HELMET', 'SNEAKERS', 'TROPHY', 'STADIUM'
    ]
  },
  {
    id: 'dream_music',
    name: 'Dream Music',
    emoji: '🎵',
    questions: [
      'GUITAR', 'DRUMS', 'PIANO', 'HEADPHONES',
      'MICROPHONE', 'STAGE', 'CONCERT', 'RECORD PLAYER'
    ]
  },
  {
    id: 'dream_ocean',
    name: 'Dream Ocean',
    emoji: '🌊',
    questions: [
      'SUBMARINE', 'DOLPHIN', 'CORAL REEF', 'TREASURE CHEST', 'SURFING SPOT',
      'YACHT', 'LIGHTHOUSE', 'MERMAID TAIL', 'SCUBA GEAR', 'UNDERWATER CASTLE'
    ]
  },
  {
    id: 'dream_dinosaur',
    name: 'Dream Dinosaur',
    emoji: '🦕',
    questions: [
      'T-REX', 'PTERODACTYL', 'TRICERATOPS', 'DINO EGG',
      'FOSSIL', 'DINO PARK', 'DINO RIDE', 'DINO ARMOR'
    ]
  },
  {
    id: 'dream_castle',
    name: 'Dream Castle',
    emoji: '🏰',
    questions: [
      'THRONE', 'CROWN', 'DRAGON', 'KNIGHT ARMOR',
      'CASTLE TOWER', 'MOAT', 'BANQUET HALL', 'ROYAL GARDEN'
    ]
  },
  {
    id: 'dream_jungle',
    name: 'Dream Jungle',
    emoji: '🌴',
    questions: [
      'MONKEY', 'PARROT', 'WATERFALL', 'VINE SWING',
      'TREE FORT', 'TIGER', 'JUNGLE MAP', 'CANOE'
    ]
  },
  {
    id: 'dream_winter',
    name: 'Dream Winter',
    emoji: '❄️',
    questions: [
      'SNOWBOARD', 'IGLOO', 'ICE CASTLE', 'SNOW GLOBE', 'HOT CHOCOLATE',
      'WINTER COAT', 'SLED', 'SKI LODGE', 'ICE SKATES', 'SNOWMAN'
    ]
  },
  {
    id: 'dream_fashion',
    name: 'Dream Fashion',
    emoji: '👗',
    questions: [
      'OUTFIT', 'SUNGLASSES', 'WATCH', 'SNEAKER COLLECTION',
      'HAT', 'JACKET', 'JEWELRY', 'HAIRSTYLE'
    ]
  }
];

function makeSlug(prompt) {
  return 'choose_your_' + prompt.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '');
}

function makeQuestion(categoryId, index, prompt) {
  const slug = makeSlug(prompt);
  return {
    id: `${categoryId}_${index}`,
    categoryId,
    prompt: `CHOOSE YOUR ${prompt}`,
    slug,
    images: [`${slug}/1.png`, `${slug}/2.png`, `${slug}/3.png`],
    options: [
      { id: 1, label: 'Option 1', image: `${slug}/1.png`, rarity: 'common' },
      { id: 2, label: 'Option 2', image: `${slug}/2.png`, rarity: 'common' },
      { id: 3, label: 'Mystery Pick', image: `${slug}/3.png`, rarity: 'rare', isMystery: true }
    ]
  };
}

// Build new categories and questions
const newCategories = newCategoryDefs.map(def => ({
  id: def.id,
  name: def.name,
  emoji: def.emoji,
  questionCount: def.questions.length
}));

const newQuestions = newCategoryDefs.flatMap(def =>
  def.questions.map((prompt, i) => makeQuestion(def.id, i, prompt))
);

console.log(`Adding ${newCategories.length} new categories with ${newQuestions.length} total questions`);

// Merge
const merged = {
  categories: [...existing.categories, ...newCategories],
  questions: [...existing.questions, ...newQuestions]
};

writeFileSync(dataPath, JSON.stringify(merged, null, 2) + '\n');
console.log(`Updated ${dataPath}`);
console.log(`Total categories: ${merged.categories.length}`);
console.log(`Total questions: ${merged.questions.length}`);

// Print all new image paths needed for S3 upload
const imagePaths = newQuestions.flatMap(q => q.images);
const uniqueDirs = [...new Set(imagePaths.map(p => p.split('/')[0]))];
console.log(`\nImage folders needed on S3 (${uniqueDirs.length}):`);
uniqueDirs.forEach(d => console.log(`  images/${d}/`));
