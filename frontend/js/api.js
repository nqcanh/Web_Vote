/**
 * API Service Client for Voting System
 */
const API_BASE_URL = window.location.origin.includes('http') ? '' : 'http://localhost:3001';

const apiClient = {
  /**
   * Fetch all teams synced from Google Sheet
   */
  async getTeams() {
    const res = await fetch(`${API_BASE_URL}/api/teams`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  },

  /**
   * Cast a vote for a team
   */
  async submitVote({ fullName, mssv, email, teamId }) {
    const res = await fetch(`${API_BASE_URL}/api/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, mssv, email, teamId })
    });
    const data = await res.json();
    return { status: res.status, ok: res.ok, ...data };
  },

  /**
   * Get voting results and leaderboard
   */
  async getResults() {
    const res = await fetch(`${API_BASE_URL}/api/results`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  },

  /**
   * Verify if MSSV belongs to classroom roster
   */
  async verifyStudent(mssv) {
    const res = await fetch(`${API_BASE_URL}/api/teams/verify-student?mssv=${encodeURIComponent(mssv)}`);
    return await res.json();
  },

  /**
   * Force sync with Google Sheets
   */
  async syncGoogleSheet() {
    const res = await fetch(`${API_BASE_URL}/api/teams/sync`, { method: 'POST' });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  }
};

window.apiClient = apiClient;
