const fs = require('fs');
const path = require('path');
const config = require('../config/config');

function removeDiacritics(str) {
  if (!str) return '';
  return str.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function parseCsvLine(text) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseSheetCsv(csvContent) {
  const lines = csvContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  const teams = [];
  let currentGroup = null;
  let currentTeamName = '';
  let currentMembers = [];
  let currentTopic = '';

  let headerIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.some(c => c.includes('Khối nhóm') || c.includes('STT') || c.includes('Tên nhóm'))) {
      headerIndex = i;
      break;
    }
  }

  const startLine = headerIndex >= 0 ? headerIndex + 1 : 0;

  function commitTeam() {
    if (currentGroup && (currentTeamName || currentMembers.length > 0)) {
      const slug = removeDiacritics(currentGroup).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      teams.push({
        id: slug,
        groupCode: currentGroup,
        teamName: currentTeamName || currentGroup,
        topic: (currentTopic && currentTopic !== '2') ? currentTopic : 'Dự án AI Thực Chiến 2026',
        members: currentMembers
      });
    }
  }

  for (let i = startLine; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 5) continue;

    let matchedGroup = null;
    for (let c = 0; c < 3; c++) {
      if (cols[c] && /^Nhóm\s*\d+/i.test(cols[c])) {
        matchedGroup = cols[c].trim();
        break;
      }
    }

    if (matchedGroup) {
      commitTeam();
      currentGroup = matchedGroup;
      currentTeamName = '';
      currentMembers = [];
      currentTopic = '';
    }

    const colTeam = cols[3];
    const colName = cols[4];
    const colMssv = cols[5];
    const colTopic = cols[6];

    if (colTeam && colTeam.length > 0 && !currentTeamName) {
      currentTeamName = colTeam;
    }
    if (colTopic && colTopic.length > 0 && !currentTopic && colTopic !== '2') {
      currentTopic = colTopic;
    }

    if (colName && colName.length > 1) {
      currentMembers.push({
        name: colName,
        mssv: (colMssv || '').toUpperCase()
      });
    } else if (colMssv && /^[a-zA-Z]{2}\d+/i.test(colMssv)) {
      currentMembers.push({
        name: `Thành viên (${colMssv})`,
        mssv: colMssv.toUpperCase()
      });
    }
  }

  commitTeam();
  return teams;
}

class SheetService {
  async fetchTeamsData(forceRefresh = false) {
    try {
      const res = await fetch(config.GOOGLE_SHEET_CSV_URL, {
        signal: AbortSignal.timeout(7000),
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const csv = await res.text();
      const teams = parseSheetCsv(csv);
      if (teams && teams.length > 0) {
        fs.mkdirSync(path.dirname(config.CACHE_FILE), { recursive: true });
        fs.writeFileSync(config.CACHE_FILE, JSON.stringify(teams, null, 2), 'utf-8');
        return { source: 'live_google_sheet', teams, updatedAt: new Date().toISOString() };
      }
    } catch (err) {
      console.warn('[SheetService] Could not fetch live Google Sheet, using cache:', err.message);
    }

    if (fs.existsSync(config.CACHE_FILE)) {
      const cached = JSON.parse(fs.readFileSync(config.CACHE_FILE, 'utf-8'));
      return { source: 'cache', teams: cached, updatedAt: new Date().toISOString() };
    }

    return { source: 'empty', teams: [], updatedAt: new Date().toISOString() };
  }

  getValidStudentsList(teams) {
    const list = [];
    (teams || []).forEach(team => {
      team.members.forEach(m => {
        if (m.mssv) {
          list.push({
            mssv: m.mssv.toUpperCase().trim(),
            name: m.name,
            teamId: team.id,
            teamName: team.teamName,
            groupCode: team.groupCode
          });
        }
      });
    });
    return list;
  }
}

module.exports = new SheetService();
