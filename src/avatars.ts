// IDs are persisted as array positions in rooms and browser profiles. Append only.
const original = [
  'Cat', 'Fox', 'Panda', 'Koala', 'Bear', 'Frog', 'Dog', 'Rabbit',
] as const
export const animals = [
  ...original,
  'Lion', 'Tiger', 'Monkey', 'Pig', 'Raccoon', 'Deer', 'Elephant', 'Mouse',
  'Owl', 'Chick', 'Penguin', 'Duck', 'Shark', 'Axolotl', 'Bee', 'Dragon',
] as const
export type AdditionalAnimal = Exclude<typeof animals[number], typeof original[number]>
