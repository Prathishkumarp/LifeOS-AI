-- Reference schema. The FastAPI app creates these tables automatically on startup.
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY, user_id VARCHAR(80) NOT NULL, title VARCHAR(180) NOT NULL,
  description TEXT DEFAULT '', priority VARCHAR(20) DEFAULT 'medium', due_date DATE,
  completed BOOLEAN DEFAULT FALSE, created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_tasks_user_id ON tasks(user_id);
CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY, user_id VARCHAR(80) NOT NULL, title VARCHAR(180) NOT NULL,
  amount DOUBLE PRECISION NOT NULL, kind VARCHAR(20) DEFAULT 'expense',
  category VARCHAR(60) DEFAULT 'General', happened_on DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_expenses_user_id ON expenses(user_id);
CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY, user_id VARCHAR(80) NOT NULL, title VARCHAR(180) NOT NULL,
  content TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_notes_user_id ON notes(user_id);
CREATE TABLE IF NOT EXISTS goals (
  id SERIAL PRIMARY KEY, user_id VARCHAR(80) NOT NULL, title VARCHAR(180) NOT NULL,
  target INTEGER NOT NULL DEFAULT 10, current INTEGER NOT NULL DEFAULT 0, due_date DATE
);
CREATE INDEX IF NOT EXISTS ix_goals_user_id ON goals(user_id);
