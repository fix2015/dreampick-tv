#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataPath = join(__dirname, '..', 'src', 'data', 'questions.json');
const data = JSON.parse(readFileSync(dataPath, 'utf8'));

// 10 extra questions for existing categories
const extras = [
  { categoryId: 'dream_space', prompt: 'MOON BASE' },
  { categoryId: 'dream_space', prompt: 'SPACE FOOD' },
  { categoryId: 'dream_superpower', prompt: 'CAPE' },
  { categoryId: 'dream_superpower', prompt: 'MASK' },
  { categoryId: 'dream_bedroom', prompt: 'DESK SETUP' },
  { categoryId: 'dream_bedroom', prompt: 'BOOKSHELF' },
  { categoryId: 'dream_treehouse', prompt: 'ZIP LINE' },
  { categoryId: 'dream_treehouse', prompt: 'LOOKOUT TOWER' },
  { categoryId: 'dream_vacation', prompt: 'WATER PARK' },
  { categoryId: 'dream_car', prompt: 'RACE TRACK' },
];

function makeSlug(prompt) {
  return 'choose_your_' + prompt.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '');
}

// Count existing questions per category
const counts = {};
for (const q of data.questions) {
  counts[q.categoryId] = (counts[q.categoryId] || 0) + 1;
}

for (const extra of extras) {
  const idx = counts[extra.categoryId] || 0;
  const slug = makeSlug(extra.prompt);
  data.questions.push({
    id: `${extra.categoryId}_${idx}`,
    categoryId: extra.categoryId,
    prompt: `CHOOSE YOUR ${extra.prompt}`,
    slug,
    images: [`${slug}/1.png`, `${slug}/2.png`, `${slug}/3.png`],
    options: [
      { id: 1, label: 'Option 1', image: `${slug}/1.png`, rarity: 'common' },
      { id: 2, label: 'Option 2', image: `${slug}/2.png`, rarity: 'common' },
      { id: 3, label: 'Mystery Pick', image: `${slug}/3.png`, rarity: 'rare', isMystery: true }
    ]
  });
  counts[extra.categoryId] = idx + 1;
}

// Update category questionCounts
for (const cat of data.categories) {
  cat.questionCount = data.questions.filter(q => q.categoryId === cat.id).length;
}

writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n');
console.log(`Total questions: ${data.questions.length}`);
console.log('Updated category counts:');
data.categories.forEach(c => console.log(`  ${c.name}: ${c.questionCount}`));
