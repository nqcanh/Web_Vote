const assert = require('assert');
const voteService = require('../services/voteService');
const sheetService = require('../services/sheetService');

console.log('================================================================');
console.log('🧪 BẮT ĐẦU CHẠY BỘ KIỂM THỬ ĐẢM BẢO CHẤT LƯỢNG (QA TEST SUITE)');
console.log('================================================================\n');

let passedCount = 0;
let failedCount = 0;

function runTest(tcName, testFn) {
  try {
    testFn();
    console.log(`✅ [PASS] ${tcName}`);
    passedCount++;
  } catch (err) {
    console.error(`❌ [FAIL] ${tcName}:`, err.message);
    failedCount++;
  }
}

async function main() {
  voteService.clearAllVotes();
  const data = await sheetService.fetchTeamsData();
  const teams = data.teams;
  const validStudents = sheetService.getValidStudentsList(teams);

  console.log(`ℹ️ [QA Setup] Đã tải ${teams.length} nhóm và ${validStudents.length} sinh viên phòng học từ ${data.source}.\n`);

  // TC01: Bình chọn hợp lệ với sinh viên có trong danh sách phòng học
  runTest('TC01: Bình chọn hợp lệ (Sinh viên thuộc lớp: CE200178 Huỳnh Khắc Kiệt)', () => {
    const res = voteService.castVote({
      fullName: 'Huỳnh Khắc Kiệt',
      mssv: 'CE200178',
      email: 'kiethkce200178@fpt.edu.vn',
      teamId: 'nhom-1',
      roomPin: 'AI2026'
    }, teams, validStudents);

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.statusCode, 201);
    assert.ok(res.voteRef.startsWith('VOTE-'));
    assert.strictEqual(res.teamName, 'Anti-Antigravity');
  });

  // TC02: Chặn người ngoài phòng học (MSSV không có trong Google Sheet)
  runTest('TC02: Xác thực phòng học: Chặn MSSV không có trong danh sách lớp', () => {
    const res = voteService.castVote({
      fullName: 'Người Lạ',
      mssv: 'SE999999', // Not in roster
      email: 'nguoila@gmail.com',
      teamId: 'nhom-2',
      roomPin: 'AI2026'
    }, teams, validStudents);

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.code, 'NOT_IN_ROSTER');
  });

  // TC03: Chống gian lận: Trùng MSSV
  runTest('TC03: Chống gian lận: Trùng MSSV (Duplicate MSSV rejected)', () => {
    const res = voteService.castVote({
      fullName: 'Huỳnh Khắc Kiệt 2',
      mssv: 'CE200178', // Same as TC01
      email: 'anotheremail@fpt.edu.vn',
      teamId: 'nhom-2',
      roomPin: 'AI2026'
    }, teams, validStudents);

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.statusCode, 409);
    assert.strictEqual(res.code, 'DUPLICATE_MSSV');
  });

  // TC04: Chống gian lận: Trùng Gmail
  runTest('TC04: Chống gian lận: Trùng Gmail (Duplicate Email rejected)', () => {
    const res = voteService.castVote({
      fullName: 'Nguyễn Khắc Thành',
      mssv: 'SE204238', // Valid student in roster
      email: 'kiethkce200178@fpt.edu.vn', // Reusing email from TC01
      teamId: 'nhom-3',
      roomPin: 'AI2026'
    }, teams, validStudents);

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.statusCode, 409);
    assert.strictEqual(res.code, 'DUPLICATE_EMAIL');
  });

  // TC05: Kiểm tra Case-Insensitive MSSV
  runTest('TC05: Kiểm tra Case-Insensitive MSSV (ce200178 equals CE200178)', () => {
    const res = voteService.castVote({
      fullName: 'Huỳnh Khắc Kiệt',
      mssv: 'ce200178', // Lowercase
      email: 'kietnew@gmail.com',
      teamId: 'nhom-4',
      roomPin: 'AI2026'
    }, teams, validStudents);

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.statusCode, 409);
    assert.strictEqual(res.code, 'DUPLICATE_MSSV');
  });

  // TC06: Validate mã phòng học sai (Room PIN check)
  runTest('TC06: Xác thực phòng học: Chặn khi nhập sai mã phòng học', () => {
    const res = voteService.castVote({
      fullName: 'Nguyễn Khắc Thành',
      mssv: 'SE204238',
      email: 'thanhnk@fpt.edu.vn',
      teamId: 'nhom-1',
      roomPin: 'WRONG_PIN_123' // Wrong room code
    }, teams, validStudents);

    assert.strictEqual(res.success, false);
    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.code, 'INVALID_ROOM_PIN');
  });

  // TC07: Validate định dạng MSSV
  runTest('TC07: Validate định dạng MSSV (Middleware Validation Check)', () => {
    const { validateVoteInput } = require('../middlewares/validator');
    let statusCode = null;
    let jsonBody = null;
    const req = {
      body: {
        fullName: 'Hoàng Văn E',
        mssv: '123456', // Invalid format
        email: 'hoangve@fpt.edu.vn',
        teamId: 'nhom-1'
      }
    };
    const res = {
      status(code) { statusCode = code; return this; },
      json(data) { jsonBody = data; return this; }
    };
    validateVoteInput(req, res, () => {});
    assert.strictEqual(statusCode, 400);
    assert.ok(jsonBody.message.includes('MSSV không đúng định dạng'));
  });

  // TC08: Validate định dạng Gmail
  runTest('TC08: Validate định dạng Gmail (Middleware Validation Check)', () => {
    const { validateVoteInput } = require('../middlewares/validator');
    let statusCode = null;
    let jsonBody = null;
    const req = {
      body: {
        fullName: 'Ngô Văn F',
        mssv: 'SE204238',
        email: 'ngovanf@@notanemail',
        teamId: 'nhom-1'
      }
    };
    const res = {
      status(code) { statusCode = code; return this; },
      json(data) { jsonBody = data; return this; }
    };
    validateVoteInput(req, res, () => {});
    assert.strictEqual(statusCode, 400);
    assert.ok(jsonBody.message.includes('Gmail không đúng định dạng'));
  });

  // TC09: Tích hợp Google Sheets: Đủ 7 nhóm và đầy đủ thành viên
  runTest('TC09: Tích hợp Google Sheets: Đủ 7 nhóm và đúng danh sách thành viên', () => {
    assert.ok(teams.length >= 7, `Expected at least 7 teams, got ${teams.length}`);
    const team1 = teams.find(t => t.id === 'nhom-1');
    assert.ok(team1, 'Nhóm 1 exists');
    assert.strictEqual(team1.teamName, 'Anti-Antigravity');
    assert.strictEqual(team1.members.length, 5);

    const kiettv = team1.members.find(m => m.name === 'Huỳnh Khắc Kiệt');
    assert.ok(kiettv, 'Member Huỳnh Khắc Kiệt exists');
    assert.strictEqual(kiettv.mssv, 'CE200178');
  });

  // TC10: Bảng kết quả thống kê chính xác số lượng votes và tỷ lệ %
  runTest('TC10: Bảng kết quả thống kê chính xác số lượng và tỷ lệ %', () => {
    // Cast a second vote by Nguyễn Ngọc Anh (SE203350)
    const res2 = voteService.castVote({
      fullName: 'Nguyễn Ngọc Anh',
      mssv: 'SE203350',
      email: 'anhnn@gmail.com',
      teamId: 'nhom-2',
      roomPin: 'AI2026'
    }, teams, validStudents);
    assert.strictEqual(res2.success, true);

    const results = voteService.getResults(teams);
    assert.strictEqual(results.totalVotes, 2);

    const nhom1Result = results.teams.find(t => t.id === 'nhom-1');
    const nhom2Result = results.teams.find(t => t.id === 'nhom-2');
    const nhom3Result = results.teams.find(t => t.id === 'nhom-3');

    assert.strictEqual(nhom1Result.votes, 1);
    assert.strictEqual(nhom1Result.percentage, 50);

    assert.strictEqual(nhom2Result.votes, 1);
    assert.strictEqual(nhom2Result.percentage, 50);

    assert.strictEqual(nhom3Result.votes, 0);
    assert.strictEqual(nhom3Result.percentage, 0);
  });

  // TC11: Concurrent submission test (Race condition)
  runTest('TC11: Chống gửi yêu cầu đồng thời (Race condition simulation)', () => {
    const payload1 = {
      fullName: 'Huỳnh Hữu Phúc',
      mssv: 'SE201562',
      email: 'phuchh@fpt.edu.vn',
      teamId: 'nhom-4',
      roomPin: 'AI2026'
    };
    const payload2 = { ...payload1 };

    const resA = voteService.castVote(payload1, teams, validStudents);
    const resB = voteService.castVote(payload2, teams, validStudents);

    const successCount = (resA.success ? 1 : 0) + (resB.success ? 1 : 0);
    assert.strictEqual(successCount, 1, 'Exactly one concurrent vote must succeed');
  });

  // TC12: Nhật ký minh bạch (Audit Trail) che giấu ký tự bảo mật
  runTest('TC12: Nhật ký minh bạch (Audit Trail Masked Data)', () => {
    const results = voteService.getResults(teams);
    assert.ok(results.auditLogs.length > 0);

    const latest = results.auditLogs[0];
    assert.ok(latest.maskedMssv.includes('****'), 'MSSV must be masked');
    assert.ok(latest.maskedEmail.includes('***@'), 'Email must be masked');
    assert.ok(latest.maskedName.includes('*'), 'Name must be masked');
  });

  console.log('\n================================================================');
  console.log(`📊 KẾT QUẢ KIỂM THỬ: ${passedCount} PASSED / ${failedCount} FAILED`);
  console.log('================================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
