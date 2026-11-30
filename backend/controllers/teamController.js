const sheetService = require('../services/sheetService');
const config = require('../config/config');

let cachedTeams = [];
let lastSyncTime = null;

class TeamController {
  async getTeams(req, res) {
    try {
      if (!cachedTeams || cachedTeams.length === 0) {
        const data = await sheetService.fetchTeamsData();
        cachedTeams = data.teams;
        lastSyncTime = data.updatedAt;
      }
      return res.json({
        success: true,
        teams: cachedTeams,
        sheetUrl: config.SHEET_VIEW_URL,
        lastUpdated: lastSyncTime
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  async syncTeams(req, res) {
    try {
      const data = await sheetService.fetchTeamsData(true);
      cachedTeams = data.teams;
      lastSyncTime = data.updatedAt;
      return res.json({
        success: true,
        message: `Đã đồng bộ thành công ${cachedTeams.length} nhóm từ Google Sheets!`,
        source: data.source,
        teams: cachedTeams
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Lỗi đồng bộ: ' + err.message });
    }
  }

  // Internal helper to get current teams for vote validation
  async getCachedTeamsList() {
    if (!cachedTeams || cachedTeams.length === 0) {
      const data = await sheetService.fetchTeamsData();
      cachedTeams = data.teams;
      lastSyncTime = data.updatedAt;
    }
    return cachedTeams;
  }

  async getValidStudentsList() {
    const teams = await this.getCachedTeamsList();
    return sheetService.getValidStudentsList(teams);
  }

  async verifyStudent(req, res) {
    try {
      const mssv = (req.query.mssv || '').trim().toUpperCase();
      if (!mssv) {
        return res.status(400).json({ success: false, message: 'Thiếu MSSV để xác minh.' });
      }
      const students = await this.getValidStudentsList();
      const student = students.find(s => s.mssv === mssv);
      if (student) {
        return res.json({
          success: true,
          inRoster: true,
          student: {
            name: student.name,
            mssv: student.mssv,
            teamId: student.teamId,
            teamName: student.teamName,
            groupCode: student.groupCode
          }
        });
      } else {
        return res.json({
          success: true,
          inRoster: false,
          message: `Mã số ${mssv} không thuộc danh sách phòng học này!`
        });
      }
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

module.exports = new TeamController();
