// Student Input Validator Middleware
function validateVoteInput(req, res, next) {
  const { fullName, mssv, email, teamId } = req.body;
  const errors = [];

  // 1. Họ và Tên
  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
    errors.push('Họ và tên không được để trống và phải có ít nhất 2 ký tự.');
  } else if (/[<>{}[\]\\]/.test(fullName)) {
    errors.push('Họ và tên chứa ký tự đặc biệt không hợp lệ.');
  }

  // 2. MSSV
  const cleanMssv = (mssv || '').trim().toUpperCase();
  if (!cleanMssv) {
    errors.push('Mã số sinh viên (MSSV) không được để trống.');
  } else if (!/^[A-Z]{2}\d{6,8}$/i.test(cleanMssv)) {
    errors.push('MSSV không đúng định dạng chuẩn trường (Ví dụ: SE123456, CE200178, SS204050).');
  }

  // 3. Gmail
  const cleanEmail = (email || '').trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!cleanEmail) {
    errors.push('Gmail không được để trống.');
  } else if (!emailRegex.test(cleanEmail)) {
    errors.push('Gmail không đúng định dạng email hợp lệ.');
  }

  // 4. Team selection
  if (!teamId || typeof teamId !== 'string' || teamId.trim().length === 0) {
    errors.push('Bạn phải chọn một nhóm dự thi để bình chọn.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: errors.join(' ')
    });
  }

  // Attach sanitized data to request
  req.sanitizedVote = {
    fullName: fullName.trim(),
    mssv: cleanMssv,
    email: cleanEmail,
    teamId: teamId.trim(),
    roomPin: (req.body.roomPin || '').trim()
  };

  next();
}

module.exports = {
  validateVoteInput
};
