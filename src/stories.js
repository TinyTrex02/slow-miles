// The story library. Every built-in recording is a public domain LibriVox reading, streamed from archive.org.
const A = 'https://archive.org/download/';
const book = (id, shelf, title, by, blurb, biome, item, files) => ({ id, shelf, title, by, blurb, biome, link: 'https://archive.org/details/' + item,
  parts: files.map(([f, name]) => ({ name, url: A + item + '/' + f + '_64kb.mp3' })) });
const pad = n => String(n).padStart(2, '0');
const roman = 'I II III IV V VI VII VIII IX X XI XII'.split(' ');
export const STORIES = [
  book('meditations', 'Stoics', 'Meditations', 'Marcus Aurelius', 'A Roman emperor’s private notes on staying steady.', 0, 'themeditationsofmarcusaurelius_1801_librivox', roman.map((r, i) => [`meditationsofmarcusaurelius_${pad(i + 1)}_aurelius`, 'Book ' + r])),
  book('epictetus', 'Stoics', 'The Golden Sayings', 'Epictetus', 'Born a slave, he taught that your mind is always your own.', 4, 'sayings_epictetus_0711_librivox', ['1 to 21', '22 to 40', '41 to 65', '66 to 90', '91 to 115', '116 to 140', '141 to 175', '176 to 188'].map((n, i) => [`goldensayings_${pad(i + 1)}_epictetus`, 'Sayings ' + n])),
  book('arthur', 'Legends', 'King Arthur and His Knights', 'Maude L. Radford', 'The sword, the round table and the quests that followed.', 2, 'king_arthur_rc_librivox', ['How Arthur Became King', 'The Good Sword Excalibur', 'The Great Feast and What Followed', 'The Order of the Round Table', 'Arthur and the Princess Guinevere', 'The Coming of Gareth', 'Sir Gareth and Lynette', 'Sir Ivaine', 'Sir Balin', 'Sir Geraint and Enid'].map((n, i) => [`kingarthur_${pad(i + 1)}_radford`, n])),
  book('japan', 'Folklore', 'Japanese Fairy Tales', 'Yei Theodora Ozaki', 'Dragon kings, a moon princess and a fisher lad lost in time.', 3, 'jap_fairytales_0808_librivox', [[1, 'My Lord Bag of Rice'], [3, 'Urashima Taro, the Fisher Lad'], [5, 'The South Pointing Carriage'], [6, 'Kintaro, the Golden Boy'], [8, 'The Man Who Did Not Wish to Die'], [9, 'The Bamboo-Cutter and the Moon-Child']].map(([i, n]) => [`japanesefairytales_${pad(i)}_ozaki`, n])),
  book('celtic', 'Folklore', 'Celtic Fairy Tales', 'Joseph Jacobs', 'Short tales from Ireland, Scotland and Wales.', 5, 'celtic_fairy_tales_0903_librivox', [[1, 'Connla and the Fairy Maiden'], [3, 'The Field of Boliauns'], [4, 'The Horned Women'], [7, 'The Shepherd of Myddvai'], [8, 'The Sprightly Tailor'], [9, 'The Story of Deirdre'], [11, 'Gold-Tree and Silver-Tree'], [12, 'King O’Toole and His Goose']].map(([i, n]) => [`celticfairytales_${pad(i)}_jacobs`, n])),
  book('franklin', 'Lives', 'Benjamin Franklin', 'His autobiography', 'A runaway printer builds a life, one habit at a time.', 6, 'franklin_autobio_gg_librivox', [[1, 'Early Youth in Boston'], [2, 'Beginning Life as a Printer'], [3, 'Arrival in Philadelphia'], [6, 'First Visit to London'], [9, 'Attaining Moral Perfection'], [10, 'Poor Richard’s Almanac']].map(([i, n]) => [`franklin_${pad(i)}_pine`, n])),
  book('walden', 'Quiet', 'Walden', 'Henry David Thoreau', 'Two years in a small cabin, paying close attention.', 1, 'walden_librivox', [['c02_p01', 'Where I Lived, part 1'], ['c02_p02', 'Where I Lived, part 2'], ['c04', 'Sounds'], ['c05', 'Solitude'], ['c06', 'Visitors'], ['c08', 'The Village']].map(([i, n]) => ['walden_' + i, n])),
];
export function ownStories(files) {
  if (!files.length) return null;
  return { id: 'own', shelf: 'Yours', title: 'Your recordings', by: 'From the stories folder', blurb: 'Narrations you added yourself.', biome: 0, parts: files.map(f => ({ name: f.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), url: 'stories/' + encodeURIComponent(f) })) };
}
