// All values here are public and included in the browser bundle. Never add tokens.
export const config = {
  language: 'ru', // 'ru' or 'uk'
  recipientName: 'Имя девушки',
  music: {
    enabled: true,
    url: 'https://music.youtube.com/watch?v=ruBsGe2HLmQ&list=LM',
    start: 20, // seconds
    end: 220,
  },
  plans: ['coffee', 'dinner', 'cinema', 'walk', 'surprise'],
  secretNote: {
    enabled: true,
    text: { ru: '', uk: '' }, // Empty value uses the translated default.
  },
  effects: { petals: true, hearts: true },
  location: '', // Place/address for the calendar event.
  dateDurationMinutes: 120,
  // Your server accepts POST { date, time, plan, planLabel, language }.
  // Keep Telegram credentials on that server. Empty = local invitation mode.
  responseEndpoint: '',
}
