import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

console.log("Server process starting...");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: any = null;
let dbFallback: any[] = [];

// Initialize Gemini AI
// Removed - moved to frontend

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === "production";

  console.log(`Server initializing in ${isProduction ? "production" : "development"} mode...`);

  // 1. Basic Middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // 2. Health Check
  app.get("/healthz", (req, res) => res.status(200).send("OK"));
  app.get("/api/health", (req, res) => res.json({ status: "ok", db: !!db }));

  // 3. Database Initialization
  try {
    const dbPath = process.env.DATABASE_PATH || (isProduction ? "/tmp/moods.db" : "moods.db");
    console.log(`Attempting to initialize database at: ${dbPath}`);
    db = new Database(dbPath);
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS mood_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mood_type TEXT NOT NULL,
        mood_score INTEGER NOT NULL,
        affirmation TEXT NOT NULL,
        image_url TEXT,
        transcript TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try {
      db.exec("ALTER TABLE mood_history ADD COLUMN transcript TEXT");
    } catch (e) {}
    console.log("Database initialized successfully.");
  } catch (error) {
    console.error("Database initialization failed, using in-memory fallback:", error);
    db = null;
  }

  // 4. API Routes
  app.get("/api/history", (req, res) => {
    try {
      if (db) {
        const history = db.prepare("SELECT id, mood_type, mood_score, affirmation, image_url, transcript, created_at FROM mood_history ORDER BY created_at DESC LIMIT 30").all();
        return res.json(history);
      }
      // Fallback
      res.json(dbFallback.slice().reverse().slice(0, 30));
    } catch (error) {
      console.error("Fetch history error:", error);
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  app.post("/api/mood", (req, res) => {
    const { mood_type, mood_score, affirmation, image_url, transcript } = req.body;
    try {
      if (db) {
        const info = db.prepare(`
          INSERT INTO mood_history (mood_type, mood_score, affirmation, image_url, transcript)
          VALUES (?, ?, ?, ?, ?)
        `).run(mood_type, mood_score, affirmation, image_url, transcript);
        return res.json({ id: info.lastInsertRowid });
      }
      // Fallback
      const newEntry = {
        id: Date.now(),
        mood_type,
        mood_score,
        affirmation,
        image_url,
        transcript,
        created_at: new Date().toISOString()
      };
      dbFallback.push(newEntry);
      res.json({ id: newEntry.id });
    } catch (error) {
      console.error("Save mood error:", error);
      res.status(500).json({ error: "Failed to save mood" });
    }
  });

  // AI Endpoints removed - moved to frontend

  // Vite middleware for development
  if (!isProduction) {
    console.log("Starting Vite in middleware mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    console.log(`Serving static files from: ${distPath}`);
    
    app.use(express.static(distPath));
    
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // 6. Start Listening
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`>>> Server successfully started and listening on port ${PORT} <<<`);
  });
}

startServer();
