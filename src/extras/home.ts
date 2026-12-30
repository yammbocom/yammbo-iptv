// Hand-picked front page: the slides of the carousel and what its rows leave out.
// Every YouTube id here belongs to a channel whose owner was checked.

// NetMovies en español, the distributor's own channel.
export const FILM_CHANNEL = 'UCLIPxE1nQC-mv3Mx3HusUoA';

// YouTube films with a proper synopsis (their feed only brings the title).
export const FILMS: Record<string, { year: number; genres: string[]; desc: string }> = {
  '1VSilc-1Jkc': {
    year: 1997, genres: ['Ciencia ficción', 'Suspense'],
    desc: 'Seis desconocidos despiertan en un laberinto de habitaciones cúbicas, algunas con trampas mortales, y tienen que encontrar juntos la salida.',
  },
  'muzssoXPq5E': {
    year: 2008, genres: ['Romance', 'Drama'],
    desc: 'Un compositor de anuncios viaja a Londres para la boda de su hija y conoce a una mujer que le cambia los planes. Con Dustin Hoffman y Emma Thompson.',
  },
};

// Compressed copies (1920 and 960 px): the originals weigh up to 1 MB each.
const art = (name: string) => ({
  image: `https://yammbo.tv/images/home/${name}.webp`,
  imageSmall: `https://yammbo.tv/images/home/${name}-s.webp`,
});

// `focus` is the CSS object-position that keeps the faces in a narrow crop.
export const SLIDES = [
  { kind: 'series', ref: 'betty-la-fea', ...art('betty-la-fea'), focus: '60% 30%' },
  { kind: 'film', ref: '1VSilc-1Jkc', ...art('el-cubo'), focus: '50% 50%' },
  { kind: 'series', ref: 'pokemon', ...art('pokemon'), focus: '52% 40%' },
  { kind: 'film', ref: 'muzssoXPq5E', ...art('la-ultima-oportunidad'), focus: '70% 30%' },
  // Light enough (0.1 MB/s) for the slow half of archive.org's mirrors; Charade was not.
  { kind: 'classic', ref: 'his_girl_friday', ...art('luna-nueva'), focus: '82% 15%' },
  { kind: 'series', ref: 'la-patrona', ...art('la-patrona'), focus: '66% 30%' },
  {
    kind: 'doc', ref: 'hqbMhHCdEDA', ...art('mar-del-norte'), focus: '78% 40%',
    desc: 'Cómo se vive el invierno en las islas del mar del Norte, entre tormentas y mareas. Un documental de DW.',
  },
];

// Classics by genre. A film sits in the first row that names one of its genres;
// Suspense goes last so that the thrillers with a clearer genre are placed first.
export const CLASSIC_ROWS: [string, string[]][] = [
  ['classicHorror', ['Terror', 'Ciencia ficción']],
  ['classicNoir', ['Cine negro']],
  ['classicComedy', ['Comedia', 'Musical']],
  ['classicAdventure', ['Aventura', 'Oeste', 'Animación', 'Familiar']],
  ['classicDrama', ['Drama', 'Romance']],
  ['classicNoir', ['Suspense']],
];

// Its uploader could not be confirmed: still in Discover, not on the front page.
export const HIDDEN_SERIES = ['sinu'];
