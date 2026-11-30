const express = require('express');
const router = express.Router();
const voteController = require('../controllers/voteController');
const { validateVoteInput } = require('../middlewares/validator');
const rateLimiter = require('../middlewares/rateLimiter');

// Submit vote with rate limit and validation
router.post('/votes', rateLimiter, validateVoteInput, (req, res) => voteController.submitVote(req, res));

// Results & Leaderboard
router.get('/results', (req, res) => voteController.getResults(req, res));

// Reset votes (QA & Testing)
router.post('/votes/reset', (req, res) => voteController.resetVotes(req, res));

module.exports = router;
