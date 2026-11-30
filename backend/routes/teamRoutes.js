const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');

router.get('/', (req, res) => teamController.getTeams(req, res));
router.post('/sync', (req, res) => teamController.syncTeams(req, res));
router.get('/verify-student', (req, res) => teamController.verifyStudent(req, res));

module.exports = router;
