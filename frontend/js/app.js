/**
 * Main Application Controller (Frontend) - Alternating Pink & Warm Theme, Sleek Dock
 */
let teamsData = [];
let selectedTeamId = null;
let isStudentVerified = false;

// Card Alternating Theme Palette (Pink, Amber, Coral, Mint)
const cardThemes = [
  { themeClass: 'card-theme-pink', badgeClass: 'bg-pink-200 text-pink-900 border-pink-400', cornerColor: '#fbcfe8', tagClass: 'bg-pink-700' },
  { themeClass: 'card-theme-amber', badgeClass: 'bg-amber-200 text-amber-900 border-amber-400', cornerColor: '#fde047', tagClass: 'bg-amber-700' },
  { themeClass: 'card-theme-coral', badgeClass: 'bg-rose-200 text-rose-900 border-rose-400', cornerColor: '#fda4af', tagClass: 'bg-rose-700' },
  { themeClass: 'card-theme-mint', badgeClass: 'bg-lime-200 text-lime-900 border-lime-400', cornerColor: '#bef264', tagClass: 'bg-emerald-800' },
  { themeClass: 'card-theme-pink', badgeClass: 'bg-pink-200 text-pink-900 border-pink-400', cornerColor: '#fbcfe8', tagClass: 'bg-pink-700' },
  { themeClass: 'card-theme-amber', badgeClass: 'bg-amber-200 text-amber-900 border-amber-400', cornerColor: '#fde047', tagClass: 'bg-amber-700' },
  { themeClass: 'card-theme-coral', badgeClass: 'bg-rose-200 text-rose-900 border-rose-400', cornerColor: '#fda4af', tagClass: 'bg-rose-700' }
];

// DOM Elements
const teamsContainer = document.getElementById('teamsContainer');
const selectedTeamStatusText = document.getElementById('selectedTeamStatusText');
const selectedTeamSummary = document.getElementById('selectedTeamSummary');
const btnSubmitVote = document.getElementById('btnSubmitVote');
const submitBtnText = document.getElementById('submitBtnText');
const submitIcon = document.getElementById('submitIcon');

const fullNameInput = document.getElementById('fullNameInput');
const mssvInput = document.getElementById('mssvInput');
const emailInput = document.getElementById('emailInput');
const roomPinInput = document.getElementById('roomPinInput');
const verificationBadge = document.getElementById('verificationBadge');

const nameError = document.getElementById('nameError');
const mssvError = document.getElementById('mssvError');
const emailError = document.getElementById('emailError');

const tabVoteBtn = document.getElementById('tabVoteBtn');
const tabLeaderboardBtn = document.getElementById('tabLeaderboardBtn');
const tabAuditBtn = document.getElementById('tabAuditBtn');

const voteView = document.getElementById('voteView');
const leaderboardView = document.getElementById('leaderboardView');
const auditView = document.getElementById('auditView');

const totalVotesBadge = document.getElementById('totalVotesBadge');
const totalVotesDisplay = document.getElementById('totalVotesDisplay');
const leaderboardList = document.getElementById('leaderboardList');
const detailedResultsGrid = document.getElementById('detailedResultsGrid');
const auditTableBody = document.getElementById('auditTableBody');

const btnSyncSheet = document.getElementById('btnSyncSheet');
const syncIcon = document.getElementById('syncIcon');
const btnRefreshResults = document.getElementById('btnRefreshResults');

// Modal Elements
const successModal = document.getElementById('successModal');
const modalVoteRef = document.getElementById('modalVoteRef');
const modalVoterName = document.getElementById('modalVoterName');
const modalTeamName = document.getElementById('modalTeamName');
const modalBtnClose = document.getElementById('modalBtnClose');
const modalBtnLeaderboard = document.getElementById('modalBtnLeaderboard');

// Toast Notification System
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto p-3.5 px-4 rounded-2xl border-3 border-slate-900 bg-white shadow-[4px_4px_0px_#0f172a] flex items-center gap-2.5 transform transition-all duration-200 translate-y-2 opacity-0 text-sm font-black`;

  let icon = 'fa-circle-info text-blue-500';
  if (type === 'success') {
    icon = 'fa-circle-check text-emerald-500';
  } else if (type === 'error') {
    icon = 'fa-triangle-exclamation text-rose-500';
  } else if (type === 'warning') {
    icon = 'fa-circle-exclamation text-amber-500';
  }

  toast.innerHTML = `
    <i class="fa-solid ${icon} text-base"></i>
    <div class="flex-1">${message}</div>
    <button class="text-slate-400 hover:text-slate-900 ml-2" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.remove('translate-y-2', 'opacity-0'));

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 250);
  }, 4000);
}

function formatDateTime(isoString) {
  if (!isoString) return '--:--:--';
  const d = new Date(isoString);
  return d.toLocaleTimeString('vi-VN') + ' ' + d.toLocaleDateString('vi-VN');
}

// 1. Fetch Teams List from Backend
async function loadTeams() {
  try {
    const data = await window.apiClient.getTeams();
    if (data.success && data.teams) {
      teamsData = data.teams;
      renderTeams(teamsData);
    }
  } catch (err) {
    showToast('Lỗi nạp dữ liệu nhóm!', 'error');
  }
}

// 2. Render Team Cards (Alternating Pink & Warm Themes)
function renderTeams(teams) {
  if (!teams || teams.length === 0) {
    teamsContainer.innerHTML = `<div class="col-span-full py-12 text-center text-xl font-black">Chưa có nhóm.</div>`;
    return;
  }

  teamsContainer.innerHTML = teams.map((team, idx) => {
    const isSelected = selectedTeamId === team.id;
    const theme = cardThemes[idx % cardThemes.length];
    const cleanTag = team.teamName.replace(/[^a-zA-Z0-9]/g, '');
    const numStr = (idx + 1) < 10 ? `0${idx + 1}` : `${idx + 1}`;

    const memberItems = team.members.map(m => `
      <div class="flex justify-between items-center py-1.5 px-2.5 rounded-lg bg-white/80 border border-slate-300 font-bold text-xs">
        <span class="text-slate-800">${escapeHtml(m.name)}</span>
        <span class="font-mono text-pink-700 font-black">${escapeHtml(m.mssv || 'N/A')}</span>
      </div>
    `).join('');

    return `
      <div 
        id="card-${team.id}"
        class="team-card team-poster-card ${theme.themeClass} p-5 cursor-pointer flex flex-col justify-between relative ${isSelected ? 'selected' : ''}"
        onclick="selectTeam('${team.id}')"
      >
        <!-- Corner Number Badge -->
        <div class="absolute top-3.5 right-3.5 corner-badge" style="background: ${theme.cornerColor};">
          ${isSelected ? '<i class="fa-solid fa-check"></i>' : numStr}
        </div>

        <div>
          <!-- Group Tag -->
          <div class="inline-block px-3 py-0.5 rounded-full ${theme.badgeClass} border text-[11px] font-black uppercase mb-2 shadow-xs">
            ${escapeHtml(team.groupCode)}
          </div>

          <!-- Big Bold Team Name -->
          <h3 class="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase leading-snug mb-2">
            ${escapeHtml(team.teamName)}
          </h3>

          <!-- Topic (Short) -->
          <p class="text-xs font-bold text-slate-600 line-clamp-2 mb-3">
            ${escapeHtml(team.topic || 'Dự án AI Thực Chiến 2026')}
          </p>

          <!-- Member Toggle -->
          <div>
            <button 
              type="button"
              onclick="toggleMembers(event, 'members-${team.id}')"
              class="w-full text-left py-1.5 px-3 rounded-xl bg-white/90 hover:bg-white border-2 border-slate-900 font-black text-xs flex items-center justify-between transition shadow-xs"
            >
              <span>THÀNH VIÊN (${team.members.length})</span>
              <i class="fa-solid fa-chevron-down text-xs" id="icon-members-${team.id}"></i>
            </button>
            <div id="members-${team.id}" class="mt-2 space-y-1 hidden">
              ${memberItems}
            </div>
          </div>
        </div>

        <!-- Card Footer -->
        <div class="mt-4 pt-3 border-t-2 border-slate-900/10 flex items-center justify-between">
          <span class="hashtag-pill ${theme.tagClass}">#${cleanTag}</span>
          <span class="award-pill">
            <i class="fa-solid ${isSelected ? 'fa-circle-check text-pink-600' : 'fa-hand-pointer'}"></i>
            ${isSelected ? 'ĐÃ CHỌN' : 'CHỌN'}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

function toggleMembers(event, containerId) {
  event.stopPropagation();
  const el = document.getElementById(containerId);
  const icon = document.getElementById('icon-' + containerId);
  if (el) {
    const isHidden = el.classList.contains('hidden');
    if (isHidden) {
      el.classList.remove('hidden');
      if (icon) icon.classList.add('rotate-180');
    } else {
      el.classList.add('hidden');
      if (icon) icon.classList.remove('rotate-180');
    }
  }
}

function selectTeam(teamId) {
  selectedTeamId = teamId;
  const team = teamsData.find(t => t.id === teamId);

  document.querySelectorAll('.team-card').forEach((card, idx) => {
    card.classList.remove('selected');
    const badge = card.querySelector('.corner-badge');
    if (badge && badge.innerHTML.includes('fa-check')) {
      const cardId = card.id.replace('card-', '');
      const teamIdx = teamsData.findIndex(t => t.id === cardId);
      const theme = cardThemes[teamIdx % cardThemes.length];
      badge.style.background = theme.cornerColor;
      badge.innerHTML = (teamIdx + 1) < 10 ? `0${teamIdx + 1}` : `${teamIdx + 1}`;
    }
  });

  const activeCard = document.getElementById(`card-${teamId}`);
  if (activeCard) {
    activeCard.classList.add('selected');
    const badge = activeCard.querySelector('.corner-badge');
    if (badge) {
      badge.style.background = '#ec4899';
      badge.innerHTML = '<i class="fa-solid fa-check"></i>';
    }
  }

  if (team) {
    selectedTeamStatusText.innerHTML = `ĐÃ CHỌN: <strong>${escapeHtml(team.teamName)}</strong>`;
    selectedTeamSummary.innerHTML = `${escapeHtml(team.teamName)} <span class="text-xs font-bold text-slate-500">(${team.groupCode})</span>`;
  }

  validateForm();
}

// Real-Time Classroom Roster Verification
let debounceVerifyTimer = null;
async function checkClassroomRoster(mssv) {
  const clean = mssv.trim().toUpperCase();
  if (!clean || clean.length < 5) {
    verificationBadge.classList.add('hidden');
    isStudentVerified = false;
    validateForm();
    return;
  }

  verificationBadge.innerHTML = `<span class="text-slate-500 font-bold"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Kiểm tra danh sách...</span>`;
  verificationBadge.classList.remove('hidden');

  try {
    const res = await window.apiClient.verifyStudent(clean);
    if (res.success && res.inRoster) {
      isStudentVerified = true;
      verificationBadge.innerHTML = `
        <div class="px-2.5 py-1 rounded-xl bg-emerald-100 border border-emerald-400 text-emerald-800 font-bold text-xs">
          <i class="fa-solid fa-circle-check text-emerald-600 mr-1"></i>Hợp lệ: <strong>${escapeHtml(res.student.name)}</strong> (${res.student.groupCode})
        </div>
      `;
      if (!fullNameInput.value.trim() || fullNameInput.value.trim() === 'Nguyễn Văn A') {
        fullNameInput.value = res.student.name;
      }
      mssvError.classList.add('hidden');
    } else {
      isStudentVerified = false;
      verificationBadge.innerHTML = `
        <div class="px-2.5 py-1 rounded-xl bg-rose-100 border border-rose-400 text-rose-800 font-bold text-xs">
          <i class="fa-solid fa-triangle-exclamation text-rose-600 mr-1"></i>MSSV không có trong danh sách phòng học AI Thực Chiến!
        </div>
      `;
    }
  } catch (err) {
    verificationBadge.classList.add('hidden');
  }
  validateForm();
}

function validateForm() {
  const name = fullNameInput.value.trim();
  const mssv = mssvInput.value.trim().toUpperCase();
  const email = emailInput.value.trim().toLowerCase();

  const isNameValid = name.length >= 2 && !/[<>{}[\]\\]/.test(name);
  const isMssvValid = /^[A-Z]{2}\d{6,8}$/i.test(mssv);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const isFormValid = isNameValid && isMssvValid && isEmailValid && selectedTeamId !== null && isStudentVerified;
  btnSubmitVote.disabled = !isFormValid;
  return isFormValid;
}

fullNameInput.addEventListener('input', () => {
  const val = fullNameInput.value.trim();
  if (val.length > 0 && val.length < 2) {
    nameError.textContent = 'Tối thiểu 2 ký tự';
    nameError.classList.remove('hidden');
  } else {
    nameError.classList.add('hidden');
  }
  validateForm();
});

mssvInput.addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase();
  const val = e.target.value.trim();

  clearTimeout(debounceVerifyTimer);
  debounceVerifyTimer = setTimeout(() => checkClassroomRoster(val), 300);

  if (val.length > 0 && !/^[A-Z]{2}\d{6,8}$/i.test(val)) {
    mssvError.textContent = 'VD: SE203350';
    mssvError.classList.remove('hidden');
  } else {
    mssvError.classList.add('hidden');
  }
  validateForm();
});

emailInput.addEventListener('input', () => {
  const val = emailInput.value.trim();
  if (val.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
    emailError.textContent = 'Email không hợp lệ';
    emailError.classList.remove('hidden');
  } else {
    emailError.classList.add('hidden');
  }
  validateForm();
});

// Submit Vote
btnSubmitVote.addEventListener('click', async () => {
  const name = fullNameInput.value.trim();
  const mssv = mssvInput.value.trim().toUpperCase();
  const email = emailInput.value.trim().toLowerCase();
  const roomPin = (roomPinInput ? roomPinInput.value.trim() : 'AI2026');

  if (!name || !mssv || !email || !selectedTeamId) {
    showToast('Vui lòng điền đủ thông tin!', 'warning');
    return;
  }

  btnSubmitVote.disabled = true;
  submitBtnText.textContent = 'ĐANG GỬI...';
  submitIcon.className = 'fa-solid fa-spinner fa-spin';

  try {
    const data = await window.apiClient.submitVote({
      fullName: name,
      mssv: mssv,
      email: email,
      teamId: selectedTeamId,
      roomPin: roomPin
    });

    if (data.ok && data.success) {
      showToast('Bình chọn thành công!', 'success');

      modalVoteRef.textContent = data.voteRef || 'VOTE-OK';
      modalVoterName.textContent = data.voterName || name;
      modalTeamName.textContent = data.teamName || selectedTeamId;
      successModal.classList.remove('hidden');

      fullNameInput.value = '';
      mssvInput.value = '';
      emailInput.value = '';
      verificationBadge.classList.add('hidden');
      isStudentVerified = false;
      selectedTeamId = null;
      renderTeams(teamsData);
      selectedTeamStatusText.textContent = 'Chưa chọn nhóm nào';
      selectedTeamSummary.textContent = '(Chưa chọn nhóm nào)';

      loadResults();
    } else {
      showToast(data.message || 'Không thành công!', 'error');
    }
  } catch (err) {
    showToast('Lỗi máy chủ!', 'error');
  } finally {
    btnSubmitVote.disabled = false;
    submitBtnText.textContent = 'GỬI BÌNH CHỌN';
    submitIcon.className = 'fa-solid fa-paper-plane';
    validateForm();
  }
});

modalBtnClose.addEventListener('click', () => successModal.classList.add('hidden'));
modalBtnLeaderboard.addEventListener('click', () => {
  successModal.classList.add('hidden');
  switchTab('leaderboard');
});

// Load Results
async function loadResults() {
  try {
    const data = await window.apiClient.getResults();
    if (data.success) {
      totalVotesBadge.textContent = data.totalVotes;
      totalVotesDisplay.textContent = data.totalVotes;

      renderLeaderboard(data.teams);
      window.renderOrUpdateVotesChart('votesChart', data.teams);
      renderDetailedResults(data.teams);
      renderAuditLogs(data.auditLogs);
    }
  } catch (err) {}
}

function renderLeaderboard(teams) {
  if (!teams || teams.length === 0) return;
  leaderboardList.innerHTML = teams.map((t, idx) => `
    <div class="flex items-center justify-between p-3 rounded-2xl border-2 border-slate-900 bg-white font-black shadow-xs">
      <div class="flex items-center gap-3">
        <span class="w-7 h-7 rounded-lg bg-pink-300 border-2 border-slate-900 flex items-center justify-center text-xs">${idx + 1}</span>
        <div>
          <div class="text-sm sm:text-base text-slate-900 uppercase">${escapeHtml(t.teamName)}</div>
          <div class="text-[11px] text-slate-500 font-bold">${escapeHtml(t.groupCode)}</div>
        </div>
      </div>
      <div class="text-right">
        <div class="text-base text-pink-700 font-black">${t.votes} phiếu</div>
        <div class="text-[11px] text-slate-500 font-bold">${t.percentage}%</div>
      </div>
    </div>
  `).join('');
}

function renderDetailedResults(teams) {
  detailedResultsGrid.innerHTML = teams.map((t, idx) => {
    const theme = cardThemes[idx % cardThemes.length];
    return `
      <div class="p-4 sm:p-5 rounded-2xl border-3 border-slate-900 ${theme.themeClass} shadow-[3px_3px_0px_#0f172a]">
        <div class="flex justify-between items-center mb-1.5">
          <span class="text-xs font-black uppercase text-slate-700">${escapeHtml(t.groupCode)}</span>
          <span class="px-2 py-0.5 rounded-full bg-lime-300 border border-slate-900 text-[11px] font-black">${t.percentage}%</span>
        </div>
        <h4 class="text-lg font-black text-slate-900 uppercase mb-2">${escapeHtml(t.teamName)}</h4>
        
        <div class="w-full bg-white rounded-full h-3 border-2 border-slate-900 mb-1.5 overflow-hidden">
          <div class="bg-gradient-to-r from-amber-400 to-pink-500 h-full" style="width: ${t.percentage}%"></div>
        </div>

        <div class="text-right text-xs font-black text-slate-700">${t.votes} phiếu</div>
      </div>
    `;
  }).join('');
}

function renderAuditLogs(logs) {
  if (!logs || logs.length === 0) return;
  auditTableBody.innerHTML = logs.map(l => `
    <tr class="hover:bg-pink-50/50">
      <td class="px-5 py-2.5 font-mono text-pink-800 font-black text-xs">${escapeHtml(l.id)}</td>
      <td class="px-5 py-2.5 text-slate-900 font-bold text-xs sm:text-sm">${escapeHtml(l.maskedName)}</td>
      <td class="px-5 py-2.5 font-mono font-bold text-xs">${escapeHtml(l.maskedMssv)}</td>
      <td class="px-5 py-2.5 font-mono text-slate-500 text-xs">${escapeHtml(l.maskedEmail)}</td>
      <td class="px-5 py-2.5">
        <span class="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-black">${escapeHtml(l.teamName)}</span>
      </td>
      <td class="px-5 py-2.5 text-slate-500 text-xs">${formatDateTime(l.createdAt)}</td>
    </tr>
  `).join('');
}

// Tab Switch
function switchTab(tab) {
  tabVoteBtn.className = 'tab-btn pb-2.5 text-slate-500 hover:text-slate-900 border-b-4 border-transparent -mb-1 flex items-center gap-2 transition';
  tabLeaderboardBtn.className = 'tab-btn pb-2.5 text-slate-500 hover:text-slate-900 border-b-4 border-transparent -mb-1 flex items-center gap-2 transition';
  tabAuditBtn.className = 'tab-btn pb-2.5 text-slate-500 hover:text-slate-900 border-b-4 border-transparent -mb-1 flex items-center gap-2 transition';

  voteView.classList.add('hidden');
  leaderboardView.classList.add('hidden');
  auditView.classList.add('hidden');

  if (tab === 'vote') {
    tabVoteBtn.className = 'tab-btn pb-2.5 text-pink-600 border-b-4 border-pink-500 -mb-1 flex items-center gap-2';
    voteView.classList.remove('hidden');
  } else if (tab === 'leaderboard') {
    tabLeaderboardBtn.className = 'tab-btn pb-2.5 text-pink-600 border-b-4 border-pink-500 -mb-1 flex items-center gap-2';
    leaderboardView.classList.remove('hidden');
    loadResults();
  } else if (tab === 'audit') {
    tabAuditBtn.className = 'tab-btn pb-2.5 text-pink-600 border-b-4 border-pink-500 -mb-1 flex items-center gap-2';
    auditView.classList.remove('hidden');
    loadResults();
  }
}

tabVoteBtn.addEventListener('click', () => switchTab('vote'));
tabLeaderboardBtn.addEventListener('click', () => switchTab('leaderboard'));
tabAuditBtn.addEventListener('click', () => switchTab('audit'));
btnRefreshResults.addEventListener('click', () => loadResults());

btnSyncSheet.addEventListener('click', async () => {
  syncIcon.classList.add('fa-spin');
  try {
    const data = await window.apiClient.syncGoogleSheet();
    if (data.success) {
      teamsData = data.teams;
      renderTeams(teamsData);
      showToast('Đã đồng bộ!', 'success');
    }
  } catch (err) {
    showToast('Lỗi đồng bộ!', 'error');
  } finally {
    syncIcon.classList.remove('fa-spin');
  }
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

document.addEventListener('DOMContentLoaded', () => {
  loadTeams();
  loadResults();
  setInterval(loadResults, 15000);
});
