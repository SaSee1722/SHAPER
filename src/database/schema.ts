import type { SQLiteDatabase } from 'expo-sqlite';

export const SCHEMA_VERSION = 1;

const V1_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT,
  age INTEGER,
  height_cm REAL,
  weight_kg REAL,
  occupation TEXT,
  daily_routine TEXT,
  wake_time TEXT,
  sleep_time TEXT,
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  onboarding_phase TEXT NOT NULL DEFAULT 'basic',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS health_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  exercises_currently INTEGER,
  exercise_types TEXT,
  physical_goals TEXT,
  focus TEXT,
  food_routine TEXT,
  dietary_restrictions TEXT,
  water_intake_liters REAL,
  target_water_liters REAL DEFAULT 2.5,
  target_sleep_hours REAL DEFAULT 8.0,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS education_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  status TEXT,
  institution TEXT,
  subjects_json TEXT NOT NULL DEFAULT '[]',
  academic_schedule TEXT,
  courses_json TEXT NOT NULL DEFAULT '[]',
  skills_json TEXT NOT NULL DEFAULT '[]',
  learning_goals TEXT,
  study_minutes_per_day INTEGER,
  preferred_study_time TEXT
);

CREATE TABLE IF NOT EXISTS work_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  job_type TEXT,
  work_start TEXT,
  work_end TEXT,
  work_days_json TEXT NOT NULL DEFAULT '[1,2,3,4,5]',
  responsibilities TEXT,
  deadlines_json TEXT NOT NULL DEFAULT '[]',
  free_time_notes TEXT
);

CREATE TABLE IF NOT EXISTS lifestyle_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  wake_routine TEXT,
  sleep_routine TEXT,
  eating_habits TEXT,
  screen_time_hours REAL,
  break_patterns TEXT,
  preferred_work_hours TEXT,
  most_active_period TEXT,
  tired_period TEXT,
  interests TEXT,
  personal_goals TEXT
);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  target_date TEXT,
  metric TEXT,
  target_value REAL,
  current_value REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  importance TEXT NOT NULL DEFAULT 'normal',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'positive',
  days_json TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
  preferred_time TEXT,
  duration_min INTEGER NOT NULL DEFAULT 15,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'flexible',
  days_json TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
  start_time TEXT,
  duration_min INTEGER NOT NULL DEFAULT 30,
  priority TEXT NOT NULL DEFAULT 'medium',
  preferred_period TEXT,
  is_important INTEGER NOT NULL DEFAULT 0,
  goal_id TEXT,
  habit_id TEXT,
  roadmap_id TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT,
  duration_min INTEGER NOT NULL DEFAULT 30,
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  is_important INTEGER NOT NULL DEFAULT 0,
  is_fixed INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'user',
  subject TEXT,
  schedule_id TEXT,
  goal_id TEXT,
  habit_id TEXT,
  roadmap_item_id TEXT,
  original_task_id TEXT,
  rescheduled_to_task_id TEXT,
  miss_reason TEXT,
  completed_at TEXT,
  notification_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);

CREATE TABLE IF NOT EXISTS task_history (
  id TEXT PRIMARY KEY NOT NULL,
  task_id TEXT NOT NULL,
  action TEXT NOT NULL,
  from_value TEXT,
  to_value TEXT,
  reason TEXT,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_history_task ON task_history(task_id);

CREATE TABLE IF NOT EXISTS health_logs (
  id TEXT PRIMARY KEY NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  value REAL NOT NULL,
  unit TEXT NOT NULL,
  details_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_health_date ON health_logs(date, type);

CREATE TABLE IF NOT EXISTS daily_reports (
  date TEXT PRIMARY KEY NOT NULL,
  planned INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  missed INTEGER NOT NULL DEFAULT 0,
  postponed INTEGER NOT NULL DEFAULT 0,
  completion_rate REAL NOT NULL DEFAULT 0,
  minutes_by_category_json TEXT NOT NULL DEFAULT '{}',
  summary TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  title TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY NOT NULL,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT,
  tool_calls_json TEXT,
  tool_call_id TEXT,
  name TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS ai_insights (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  evidence_json TEXT,
  priority INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'new',
  dedupe_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_insights_status ON ai_insights(status);

CREATE TABLE IF NOT EXISTS learning_roadmaps (
  id TEXT PRIMARY KEY NOT NULL,
  skill TEXT NOT NULL,
  current_level TEXT NOT NULL DEFAULT 'beginner',
  goal TEXT,
  goal_id TEXT,
  daily_minutes INTEGER NOT NULL DEFAULT 45,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roadmap_items (
  id TEXT PRIMARY KEY NOT NULL,
  roadmap_id TEXT NOT NULL REFERENCES learning_roadmaps(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  stage TEXT NOT NULL,
  week INTEGER NOT NULL DEFAULT 1,
  topic TEXT NOT NULL,
  explanation TEXT NOT NULL,
  objective TEXT NOT NULL,
  practical_task TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 30,
  kind TEXT NOT NULL DEFAULT 'lesson',
  status TEXT NOT NULL DEFAULT 'pending',
  understanding INTEGER,
  task_id TEXT,
  completed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_roadmap_items_rm ON roadmap_items(roadmap_id, order_index);

CREATE TABLE IF NOT EXISTS daily_reviews (
  id TEXT PRIMARY KEY NOT NULL,
  date TEXT UNIQUE NOT NULL,
  conversation_id TEXT,
  mood TEXT,
  summary TEXT,
  missed_reasons_json TEXT NOT NULL DEFAULT '[]',
  new_goals_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL,
  importance INTEGER NOT NULL DEFAULT 3,
  created_at TEXT NOT NULL,
  expires_at TEXT
);

CREATE TABLE IF NOT EXISTS proposals (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  operations_json TEXT NOT NULL,
  diff_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  conversation_id TEXT,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);
`;

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const verRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = verRow?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(V1_SQL);
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT OR IGNORE INTO user_profile (id, onboarding_completed, onboarding_phase, created_at, updated_at) VALUES (1, 0, 'basic', ?, ?)`,
      now,
      now
    );
    await db.runAsync(`INSERT OR IGNORE INTO health_profile (id) VALUES (1)`);
    await db.runAsync(`INSERT OR IGNORE INTO education_profile (id) VALUES (1)`);
    await db.runAsync(`INSERT OR IGNORE INTO work_profile (id) VALUES (1)`);
    await db.runAsync(`INSERT OR IGNORE INTO lifestyle_profile (id) VALUES (1)`);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }
}
