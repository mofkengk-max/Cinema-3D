// All cinema details live here. Edit this file to change venues.
const numbered = (letter, count) => Array.from({ length: count }, (_, i) => letter + (i + 1));

export const CINEMA = {
  movie: {
    title: 'Avengers: Doomsday',
    venue: 'Hyde Park, VIP 1',
    showing: 'Monday 28 December, 19:30',
    rating: '13 L PPS V',
    minutes: 165,
    directors: 'Anthony and Joe Russo',
    cast: 'Robert Downey Jr., Chris Evans, Chris Hemsworth, Pedro Pascal, Florence Pugh',
    story: 'Heroes from different universes come together to face the threat of Doctor Doom.'
  },
  price: 150, // rand per seat (example only, use the real price)
  metres: {   // estimates, replace with real measurements
    seatSpacing: 0.7,
    rowDepth: 1.2,
    rowRise: 0.35,
    eyeHeight: 1.15,
    screenWidth: 10,
    screenHeight: 4.2,
    screenBottom: 1.2,
    frontRowDistance: 6
  },
  booked: ['AW'],
  // [first column, seat names] for each row, A is the front
  rows: [
    [1, ['AW', ...numbered('A', 13)]],
    [0, numbered('B', 15)],
    [2, numbered('C', 13)],
    [2, numbered('D', 13)],
    [2, numbered('E', 13)],
    [2, numbered('F', 13)],
    [0, numbered('G', 15)],
    [1, numbered('H', 14)]
  ]
};
