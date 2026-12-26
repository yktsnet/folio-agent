-- Records of LLM answers that broke the answer format rules. Used to count which mistakes are frequent
-- and address only those in the prompt or code. Holds no visitor input.
CREATE TABLE IF NOT EXISTS answer_violations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  route TEXT NOT NULL,
  attempt INTEGER NOT NULL,
  kinds TEXT NOT NULL,
  answer TEXT NOT NULL
);
