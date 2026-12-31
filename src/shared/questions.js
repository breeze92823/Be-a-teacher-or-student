// Lesson questions: [question, right answer, wrong answers...]. Maths ones are generated.
export const QUESTIONS = {
  english: [
    ['What is the opposite of "hot"?', 'Cold', 'Warm', 'Sunny'], ['Which word is a noun?', 'Table', 'Quickly', 'Jump'], ['What is the plural of "mouse"?', 'Mice', 'Mouses', 'Mousies'], ['Which word rhymes with "cake"?', 'Lake', 'Cook', 'Cat'],
    ['Which is spelled right?', 'Because', 'Becuase', 'Becos'], ['What ends a question?', 'A question mark', 'A comma', 'A full stop'], ['Which word is a verb?', 'Run', 'Blue', 'Chair'], ['What is the past tense of "go"?', 'Went', 'Goed', 'Gone-ed'],
    ['Which word means "very big"?', 'Huge', 'Tiny', 'Thin'], ['What is the plural of "child"?', 'Children', 'Childs', 'Childes'], ['Which word is an adjective?', 'Shiny', 'Sing', 'Spoon'], ['What do you call a person who writes books?', 'An author', 'A pilot', 'A baker'],
    ['How many vowels are in "banana"?', 'Three', 'Two', 'Six'], ['Which word comes first in a dictionary?', 'Apple', 'Zebra', 'Mango'], ['What is a baby cat called?', 'Kitten', 'Puppy', 'Cub'], ['Which one is a full sentence?', 'The dog barked.', 'The big red', 'Under the'],
  ],
  geography: [
    ['What is the largest ocean?', 'The Pacific', 'The Arctic', 'The Atlantic'], ['Which way does the sun rise?', 'East', 'West', 'North'], ['What is the longest side of a compass needle marked?', 'North', 'Left', 'Down'], ['What do we call land with water all around?', 'An island', 'A desert', 'A valley'],
    ['Which country has the city of Paris?', 'France', 'Spain', 'Japan'], ['What is a very dry place called?', 'A desert', 'A swamp', 'A forest'], ['Which continent is Egypt in?', 'Africa', 'Europe', 'Asia'], ['What is the tallest mountain?', 'Mount Everest', 'Mount Molehill', 'Ben Nevis'],
    ['What shape is the Earth?', 'Round like a ball', 'Flat', 'A cube'], ['What do you use to find places?', 'A map', 'A spoon', 'A piano'], ['Where do penguins live in the wild?', 'Antarctica', 'The Sahara', 'Paris'], ['What comes out of a volcano?', 'Lava', 'Lemonade', 'Snow'],
    ['How many continents are there?', 'Seven', 'Three', 'Twenty'], ['Which country is shaped like a boot?', 'Italy', 'Canada', 'India'],
  ],
  history: [
    ['Who built the pyramids?', 'Ancient Egyptians', 'Pirates', 'Robots'], ['What did knights wear?', 'Armour', 'Pyjamas', 'Raincoats'], ['Where did kings often live?', 'In castles', 'In tents', 'In boats'], ['What did cave people paint on?', 'Cave walls', 'Tablets', 'Paper'],
    ['Which came first?', 'The wheel', 'The car', 'The rocket'], ['What did Vikings sail in?', 'Longships', 'Submarines', 'Canoes'], ['Who wore togas?', 'Romans', 'Astronauts', 'Cowboys'], ['What did people use before light bulbs?', 'Candles', 'Phones', 'Lasers'],
    ['What do we call old bones in rock?', 'Fossils', 'Marbles', 'Coins'], ['Who first walked on the Moon?', 'Neil Armstrong', 'A farmer', 'King Arthur'], ['What did writers use long ago?', 'A quill', 'A keyboard', 'A mouse'], ['How long is a century?', '100 years', '10 years', '1000 years'],
  ],
  science: [
    ['What do bees make?', 'Honey', 'Milk', 'Jam'], ['What do plants need to grow?', 'Sunlight', 'Television', 'Shoes'], ['What is frozen water?', 'Ice', 'Steam', 'Sand'], ['How many legs has a spider?', 'Eight', 'Six', 'Four'],
    ['What pulls things to the ground?', 'Gravity', 'Magic', 'Wind'], ['Which planet do we live on?', 'Earth', 'Mars', 'Saturn'], ['What do magnets pull?', 'Iron', 'Wood', 'Glass'], ['What do lungs do?', 'Breathe', 'Think', 'Walk'],
  ],
}
export function makeQuestion(subject, rnd, level = 1) {
  if (subject === 'maths') {
    const hard = Math.min(1, level / 25), k = rnd()
    let q, a
    const n = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))
    if (k < 0.4) { const x = n(3, 12 + Math.round(hard * 60)), y = n(2, 12 + Math.round(hard * 40)); q = `${x} + ${y} = ?`; a = x + y }
    else if (k < 0.7) { const y = n(2, 10 + Math.round(hard * 30)), z = n(1, 12 + Math.round(hard * 30)); q = `${y + z} − ${y} = ?`; a = z }
    else { const x = n(2, 5 + Math.round(hard * 7)), y = n(2, 6 + Math.round(hard * 6)); q = `${x} × ${y} = ?`; a = x * y }
    const wrong = new Set()
    while (wrong.size < 2) { const w = a + n(-4, 5); if (w !== a && w >= 0) wrong.add(w) }
    return { q, a: String(a), wrong: [...wrong].map(String) }
  }
  const list = QUESTIONS[subject] || QUESTIONS.science
  const [q, a, ...wrong] = list[Math.floor(rnd() * list.length)]
  return { q, a, wrong }
}
