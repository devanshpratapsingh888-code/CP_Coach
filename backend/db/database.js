import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure the directory exists (just in case)
if (!fs.existsSync(__dirname)) {
  fs.mkdirSync(__dirname, { recursive: true });
}

// Initialize SQLite database
const dbPath = path.join(__dirname, 'coach.db');
const db = new Database(dbPath, { verbose: null }); // Pass console.log if debugging is needed
db.pragma('journal_mode = WAL');

// Migrations
const initDb = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      handle TEXT PRIMARY KEY,
      created_at INTEGER,
      last_seen INTEGER,
      current_rating INTEGER,
      peak_rating INTEGER,
      total_solved INTEGER
    );

    CREATE TABLE IF NOT EXISTS agent_memory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      agent TEXT,
      memory_key TEXT,
      memory_value TEXT,
      updated_at INTEGER,
      UNIQUE(handle, agent, memory_key)
    );

    CREATE TABLE IF NOT EXISTS practice_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      created_at INTEGER,
      week_start INTEGER,
      plan_json TEXT,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS plan_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      plan_id INTEGER,
      task_id TEXT,
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS streaks (
      handle TEXT PRIMARY KEY,
      current_streak INTEGER DEFAULT 0,
      longest_streak INTEGER DEFAULT 0,
      last_activity_date TEXT,
      total_practice_days INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      achievement_key TEXT,
      achievement_title TEXT,
      achievement_desc TEXT,
      unlocked_at INTEGER,
      UNIQUE(handle, achievement_key)
    );

    CREATE TABLE IF NOT EXISTS conversation_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      role TEXT,
      content TEXT,
      agent_context TEXT,
      timestamp INTEGER
    );

    CREATE TABLE IF NOT EXISTS coaching_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      handle TEXT,
      started_at INTEGER,
      last_active INTEGER,
      session_summary TEXT
    );
  `);
};

initDb();

// ---------------------------
// Users
// ---------------------------
export const getUser = (handle) => {
  return db.prepare('SELECT * FROM users WHERE handle = ?').get(handle);
};

export const upsertUser = (handle, data = {}) => {
  const now = Date.now();
  const existing = getUser(handle);
  if (existing) {
    db.prepare(`
      UPDATE users SET 
        last_seen = ?, 
        current_rating = COALESCE(?, current_rating),
        peak_rating = COALESCE(?, peak_rating),
        total_solved = COALESCE(?, total_solved)
      WHERE handle = ?
    `).run(
      now, 
      data.current_rating || null, 
      data.peak_rating || null, 
      data.total_solved || null, 
      handle
    );
  } else {
    db.prepare(`
      INSERT INTO users (handle, created_at, last_seen, current_rating, peak_rating, total_solved)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      handle, 
      now, 
      now, 
      data.current_rating || null, 
      data.peak_rating || null, 
      data.total_solved || null
    );
  }
};

// ---------------------------
// Agent Memory
// ---------------------------
export const getMemory = (handle, agent, key) => {
  const row = db.prepare('SELECT memory_value FROM agent_memory WHERE handle = ? AND agent = ? AND memory_key = ?').get(handle, agent, key);
  return row ? row.memory_value : null;
};

export const setMemory = (handle, agent, key, value) => {
  const now = Date.now();
  db.prepare(`
    INSERT INTO agent_memory (handle, agent, memory_key, memory_value, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(handle, agent, memory_key) DO UPDATE SET 
      memory_value = excluded.memory_value,
      updated_at = excluded.updated_at
  `).run(handle, agent, key, value, now);
};

// ---------------------------
// Practice Plans
// ---------------------------
export const getPlan = (handle) => {
  return db.prepare('SELECT * FROM practice_plans WHERE handle = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 1').get(handle);
};

export const savePlan = (handle, planJson, weekStart) => {
  const now = Date.now();
  // Deactivate old plans
  db.prepare('UPDATE practice_plans SET is_active = 0 WHERE handle = ?').run(handle);
  
  const result = db.prepare(`
    INSERT INTO practice_plans (handle, created_at, week_start, plan_json, is_active)
    VALUES (?, ?, ?, ?, 1)
  `).run(handle, now, weekStart, planJson);
  return result.lastInsertRowid;
};

export const completeTask = (handle, planId, taskId) => {
  const now = Date.now();
  // Check if already completed
  const existing = db.prepare('SELECT id FROM plan_completions WHERE handle = ? AND plan_id = ? AND task_id = ?').get(handle, planId, taskId);
  if (!existing) {
    db.prepare('INSERT INTO plan_completions (handle, plan_id, task_id, completed_at) VALUES (?, ?, ?, ?)').run(handle, planId, taskId, now);
  }
};

// ---------------------------
// Streaks
// ---------------------------
export const getStreak = (handle) => {
  const row = db.prepare('SELECT * FROM streaks WHERE handle = ?').get(handle);
  if (!row) return { current_streak: 0, longest_streak: 0, last_activity_date: null, total_practice_days: 0 };
  return row;
};

export const updateStreak = (handle, activityDate) => {
  const streak = getStreak(handle);
  
  if (!streak.last_activity_date) {
    db.prepare(`
      INSERT INTO streaks (handle, current_streak, longest_streak, last_activity_date, total_practice_days)
      VALUES (?, 1, 1, ?, 1)
      ON CONFLICT(handle) DO UPDATE SET
        current_streak = 1,
        longest_streak = MAX(longest_streak, 1),
        last_activity_date = excluded.last_activity_date,
        total_practice_days = total_practice_days + 1
    `).run(handle, activityDate);
    return;
  }
  
  if (streak.last_activity_date === activityDate) {
    return; // Already updated today
  }

  // Basic date parsing to check if it's the next day
  // Assuming activityDate is 'YYYY-MM-DD'
  const lastDate = new Date(streak.last_activity_date);
  const currDate = new Date(activityDate);
  const diffTime = Math.abs(currDate - lastDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let newCurrent = streak.current_streak;
  if (diffDays === 1) {
    // Consecutive day
    newCurrent += 1;
  } else if (diffDays > 1) {
    // Streak broken
    newCurrent = 1;
  }
  
  const newLongest = Math.max(streak.longest_streak, newCurrent);

  db.prepare(`
    UPDATE streaks SET 
      current_streak = ?,
      longest_streak = ?,
      last_activity_date = ?,
      total_practice_days = total_practice_days + 1
    WHERE handle = ?
  `).run(newCurrent, newLongest, activityDate, handle);
};

// ---------------------------
// Achievements
// ---------------------------
export const getAchievements = (handle) => {
  return db.prepare('SELECT * FROM achievements WHERE handle = ? ORDER BY unlocked_at DESC').all(handle);
};

export const unlockAchievement = (handle, key, title, desc) => {
  const now = Date.now();
  const existing = db.prepare('SELECT id FROM achievements WHERE handle = ? AND achievement_key = ?').get(handle, key);
  if (!existing) {
    db.prepare(`
      INSERT INTO achievements (handle, achievement_key, achievement_title, achievement_desc, unlocked_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(handle, key, title, desc, now);
    return true; // Newly unlocked
  }
  return false;
};

// ---------------------------
// Conversation History
// ---------------------------
export const getConversationHistory = (handle, limit = 20) => {
  return db.prepare('SELECT * FROM conversation_history WHERE handle = ? ORDER BY timestamp DESC LIMIT ?').all(handle, limit).reverse();
};

export const saveMessage = (handle, role, content, agentContext = null) => {
  const now = Date.now();
  db.prepare(`
    INSERT INTO conversation_history (handle, role, content, agent_context, timestamp)
    VALUES (?, ?, ?, ?, ?)
  `).run(handle, role, content, agentContext, now);
};

// ---------------------------
// Coaching Sessions
// ---------------------------
export const upsertCoachingSession = (handle) => {
  const now = Date.now();
  const existing = db.prepare('SELECT id, started_at FROM coaching_sessions WHERE handle = ? ORDER BY last_active DESC LIMIT 1').get(handle);
  
  if (!existing || (now - existing.last_active > 1000 * 60 * 60 * 4)) { // 4 hours inactivity = new session
    db.prepare('INSERT INTO coaching_sessions (handle, started_at, last_active) VALUES (?, ?, ?)').run(handle, now, now);
  } else {
    db.prepare('UPDATE coaching_sessions SET last_active = ? WHERE id = ?').run(now, existing.id);
  }
};
