// Static configuration and hand-maintained game data.

export const WORLD = 'Kanda';
export const TIME_ZONE = 'Europe/Warsaw';
export const SERVER_SAVE_HOUR = 10;

export const URLS = {
  tibiaData: 'https://api.tibiadata.com/v5',
  officialBoosts: 'https://www.tibia.com/library/?subtopic=creatures',
  officialCalendar: 'https://www.tibia.com/news/?subtopic=eventcalendar',
  tibiaGGEvents: 'https://tibia.gg/en/articles/events',
};

export const DREAM_COURTS = {
  // The arena boss advances to the next one in this order at every server save.
  bosses: ['Plagueroot', 'Malofur Mangrinder', 'Maxxenius', 'Alptramun', 'Izcandar the Banished'],
  // Known Kanda boss for the server day starting at 10:00 Europe/Warsaw on `date`
  // (29.11 10:00 - 30.11 09:59). Adjust if an extra server save shifts the rotation.
  anchor: { date: '2026-11-29', boss: 'Maxxenius' },
};

export const TIBIADROME = {
  // Rotations start and end at the server save of every other Wednesday.
  lengthDays: 14,
  anchor: { date: '2026-11-25', rotation: 141 },
};

export const RASHID = {
  Monday: 'Svargrond', Tuesday: 'Liberty Bay', Wednesday: 'Port Hope',
  Thursday: 'Ankrahmun', Friday: 'Darashia', Saturday: 'Edron', Sunday: 'Carlin',
};

// Captured from the official November 2026 calendar, for situations in which
// both live event sources block automated HTTP requests. These dates expire.
export const EVENTS_SNAPSHOT = [
  { title: 'Double Experience and Skill', start: '2026-11-20', end: '2026-11-23', description: 'Double XP and skills' },
  { title: 'Last Creep Standing', start: '2026-11-20', end: '2026-11-25', description: 'Scheduled Tibia event' },
  { title: 'Rapid Respawn', start: '2026-12-04', end: '2026-12-07', description: 'Faster creature respawns' },
];
