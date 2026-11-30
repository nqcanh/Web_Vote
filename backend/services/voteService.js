const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/config');

function maskName(name) {
  if (!name) return '***';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0] + '***';
  return parts.map((p, idx) => {
    if (idx === 0) return p;
    if (idx === parts.length - 1) return p[0] + '***';
    return p[0] + '*';
  }).join(' ');
}

function maskMssv(mssv) {
  if (!mssv || mssv.length < 4) return '****';
  return mssv.slice(0, 4) + '****';
}

function maskEmail(email) {
  if (!email || !email.includes('@')) return '***@***';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

class VoteService {
  constructor() {
    this.votes = [];
    this.init();
  }

  init() {
    fs.mkdirSync(config.DATA_DIR, { recursive: true });
    if (fs.existsSync(config.VOTES_FILE)) {
      try {
        const raw = fs.readFileSync(config.VOTES_FILE, 'utf-8');
        this.votes = JSON.parse(raw);
      } catch (err) {
        console.error('[VoteService] Failed to load votes, reset empty:', err.message);
        this.votes = [];
      }
    } else {
      this.votes = [];
      this.save();
    }
  }

  save() {
    const tempFile = `${config.VOTES_FILE}.${Date.now()}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(this.votes, null, 2), 'utf-8');
    fs.renameSync(tempFile, config.VOTES_FILE);
  }

  castVote({ fullName, mssv, email, teamId, roomPin, ip, userAgent }, teamsList, validStudentsList = []) {
    const cMssv = (mssv || '').trim().toUpperCase();
    const cEmail = (email || '').trim().toLowerCase();
    const cName = (fullName || '').trim();
    const cTeamId = (teamId || '').trim();

    // 0. Classroom Student Verification (Chỉ sinh viên trong danh sách lớp từ Google Sheet mới được vote)
    let verifiedStudent = null;
    if (validStudentsList && validStudentsList.length > 0) {
      verifiedStudent = validStudentsList.find(s => s.mssv === cMssv);
      if (!verifiedStudent) {
        return {
          success: false,
          statusCode: 403,
          code: 'NOT_IN_ROSTER',
          message: `Mã số sinh viên ${cMssv} không có trong danh sách sinh viên của phòng học này! Bạn không có quyền bình chọn.`
        };
      }
    }

    // 0.1 Optional Room PIN check (Xác nhận đang ngồi trong phòng học)
    if (roomPin && roomPin.trim().toUpperCase() !== config.ROOM_PIN.toUpperCase()) {
      return {
        success: false,
        statusCode: 403,
        code: 'INVALID_ROOM_PIN',
        message: `Mã xác thực phòng học không chính xác! Vui lòng nhập mã phòng do Giảng viên cung cấp.`
      };
    }

    // 1. Anti-Cheat: Unique MSSV
    const existingMssv = this.votes.find(v => v.mssv === cMssv);
    if (existingMssv) {
      return {
        success: false,
        statusCode: 409,
        code: 'DUPLICATE_MSSV',
        message: `Mã số sinh viên ${cMssv} đã tham gia bình chọn trước đó! Mỗi sinh viên chỉ được bình chọn 1 lần duy nhất.`
      };
    }

    // 2. Anti-Cheat: Unique Gmail
    const existingEmail = this.votes.find(v => v.email === cEmail);
    if (existingEmail) {
      return {
        success: false,
        statusCode: 409,
        code: 'DUPLICATE_EMAIL',
        message: `Email ${cEmail} đã được sử dụng để bình chọn! Mỗi tài khoản chỉ được bỏ 1 phiếu duy nhất.`
      };
    }

    // 3. Team Existence Verification
    const chosenTeam = teamsList.find(t => t.id === cTeamId);
    if (!chosenTeam) {
      return {
        success: false,
        statusCode: 400,
        code: 'INVALID_TEAM',
        message: `Nhóm dự thi đã chọn (${cTeamId}) không tồn tại trong danh sách hợp lệ.`
      };
    }

    const voteRecord = {
      id: 'VOTE-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      fullName: cName,
      mssv: cMssv,
      email: cEmail,
      teamId: cTeamId,
      teamName: chosenTeam.teamName,
      groupCode: chosenTeam.groupCode,
      ip: ip || '127.0.0.1',
      userAgent: userAgent || 'Unknown',
      createdAt: new Date().toISOString()
    };

    this.votes.push(voteRecord);
    this.save();

    return {
      success: true,
      statusCode: 201,
      message: `Bình chọn thành công cho nhóm "${voteRecord.teamName}"! Cảm ơn bạn đã tham gia.`,
      voteRef: voteRecord.id,
      teamName: voteRecord.teamName,
      voterName: voteRecord.fullName,
      votedAt: voteRecord.createdAt
    };
  }

  getResults(teamsList) {
    const totalVotes = this.votes.length;
    const countMap = {};

    teamsList.forEach(t => {
      countMap[t.id] = 0;
    });

    this.votes.forEach(v => {
      if (countMap[v.teamId] !== undefined) {
        countMap[v.teamId]++;
      } else {
        countMap[v.teamId] = 1;
      }
    });

    const teamsResult = teamsList.map(t => {
      const votes = countMap[t.id] || 0;
      const percentage = totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
      return {
        id: t.id,
        groupCode: t.groupCode,
        teamName: t.teamName,
        topic: t.topic,
        membersCount: t.members.length,
        members: t.members,
        votes,
        percentage
      };
    });

    teamsResult.sort((a, b) => b.votes - a.votes || a.groupCode.localeCompare(b.groupCode));

    const auditLogs = this.votes.slice(-15).reverse().map(v => ({
      id: v.id,
      maskedName: maskName(v.fullName),
      maskedMssv: maskMssv(v.mssv),
      maskedEmail: maskEmail(v.email),
      teamName: v.teamName,
      groupCode: v.groupCode,
      createdAt: v.createdAt
    }));

    return {
      totalVotes,
      teams: teamsResult,
      auditLogs,
      lastUpdated: new Date().toISOString()
    };
  }

  clearAllVotes() {
    this.votes = [];
    this.save();
    return { success: true, message: 'Tất cả phiếu bầu đã được làm sạch.' };
  }
}

module.exports = new VoteService();
