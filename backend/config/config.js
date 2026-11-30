const path = require('path');

module.exports = {
  PORT: process.env.PORT || 3001,
  ROOM_PIN: process.env.ROOM_PIN || 'AI2026',
  GOOGLE_SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/10jBJAt68jSR1cXLyDQuTV93GTu0tZ_9CfXqbzLTCAVg/export?format=csv&gid=0',
  SHEET_VIEW_URL: 'https://docs.google.com/spreadsheets/d/10jBJAt68jSR1cXLyDQuTV93GTu0tZ_9CfXqbzLTCAVg/edit?gid=0#gid=0',
  DATA_DIR: path.join(__dirname, '..', 'data'),
  CACHE_FILE: path.join(__dirname, '..', 'data', 'teams_cache.json'),
  VOTES_FILE: path.join(__dirname, '..', 'data', 'votes.json'),
  FRONTEND_DIR: path.join(__dirname, '..', '..', 'frontend')
};
