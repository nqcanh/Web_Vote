const express = require('express');
const path = require('path');
const config = require('./config/config');
const teamRoutes = require('./routes/teamRoutes');
const voteRoutes = require('./routes/voteRoutes');
const teamController = require('./controllers/teamController');

const app = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable CORS for frontend flexibility
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// API Routes
app.use('/api/teams', teamRoutes);
app.use('/api', voteRoutes);

// Static frontend delivery
app.use(express.static(config.FRONTEND_DIR));

// Fallback to frontend index.html for SPA routing
app.use((req, res) => {
  res.sendFile(path.join(config.FRONTEND_DIR, 'index.html'));
});

// Server Initialization
async function startServer() {
  console.log('[Backend] Đang khởi tạo và nạp dữ liệu nhóm từ Google Sheet...');
  await teamController.getCachedTeamsList();
  
  const server = app.listen(config.PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 BACKEND VOTING SERVER ĐÃ SẴN SÀNG!`);
    console.log(`🌐 Web App:    http://localhost:${config.PORT}`);
    console.log(`📡 Teams API:  http://localhost:${config.PORT}/api/teams`);
    console.log(`📊 Results API: http://localhost:${config.PORT}/api/results`);
    console.log(`=======================================================`);
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
