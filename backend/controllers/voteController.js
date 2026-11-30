const voteService = require('../services/voteService');
const teamController = require('./teamController');

class VoteController {
  async submitVote(req, res) {
    try {
      const { fullName, mssv, email, teamId, roomPin } = req.sanitizedVote;
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const userAgent = req.headers['user-agent'];

      const teamsList = await teamController.getCachedTeamsList();
      const validStudentsList = await teamController.getValidStudentsList();

      const result = voteService.castVote(
        { fullName, mssv, email, teamId, roomPin, ip, userAgent },
        teamsList,
        validStudentsList
      );

      return res.status(result.statusCode).json(result);
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Đã xảy ra lỗi máy chủ khi ghi nhận phiếu: ' + err.message
      });
    }
  }

  async getResults(req, res) {
    try {
      const teamsList = await teamController.getCachedTeamsList();
      const results = voteService.getResults(teamsList);
      return res.json({
        success: true,
        ...results
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  resetVotes(req, res) {
    const result = voteService.clearAllVotes();
    return res.json(result);
  }
}

module.exports = new VoteController();
