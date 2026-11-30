// Anti-Spam Rate Limiter per IP
const ipHistory = new Map();

function rateLimiter(req, res, next) {
  if (req.method === 'POST') {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();
    const timestamps = (ipHistory.get(ip) || []).filter(t => now - t < 60000);
    
    if (timestamps.length >= 25) {
      return res.status(429).json({
        success: false,
        message: 'Bạn đang thao tác quá nhanh. Vui lòng thử lại sau 1 phút.'
      });
    }
    
    timestamps.push(now);
    ipHistory.set(ip, timestamps);
  }
  next();
}

module.exports = rateLimiter;
