import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "apppass",
  database: process.env.DB_NAME || "smartgrocer",
  waitForConnections: true,
  connectionLimit: 10,
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error" });
  }
});

// List pantry items
app.get("/api/pantry", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id AS userId, name, category, quantity, unit,
              purchased_at AS purchasedAt, expires_at AS expiresAt, status, notes
       FROM pantry_items
       ORDER BY expires_at IS NULL, expires_at ASC, id DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching pantry items:", err);
    res.status(500).json({ error: "Failed to fetch pantry items" });
  }
});

// Create pantry item
app.post("/api/pantry", async (req, res) => {
  const {
    name,
    category = null,
    quantity = 1,
    unit = null,
    purchasedAt = null,
    expiresAt = null,
    status = "fresh",
    notes = null,
  } = req.body || {};

  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "Name is required" });
  }

  // Default purchasedAt to today if not provided, so we can display "Date Added"
  const purchaseDate = purchasedAt || new Date().toISOString().slice(0, 10);

  try {
    const [result] = await pool.query(
      `INSERT INTO pantry_items (user_id, name, category, quantity, unit, purchased_at, expires_at, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        1, // demo user_id
        name,
        category,
        quantity,
        unit,
        purchaseDate,
        expiresAt,
        status,
        notes,
      ]
    );

    const [rows] = await pool.query(
      `SELECT id, user_id AS userId, name, category, quantity, unit,
              purchased_at AS purchasedAt, expires_at AS expiresAt, status, notes
       FROM pantry_items
       WHERE id = ?`,
      [result.insertId]
    );

    // log event: added
    await pool.query(
      `INSERT INTO events (user_id, pantry_item_id, type) VALUES (?, ?, ?)`,
      [1, result.insertId, "added"]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("Error creating pantry item:", err);
    res.status(500).json({ error: "Failed to create pantry item" });
  }
});

// Update pantry item
app.patch("/api/pantry/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid id" });

  const fields = [];
  const values = [];
  const allowed = ["name", "category", "quantity", "unit", "purchasedAt", "expiresAt", "status", "notes"];

  for (const key of allowed) {
    if (key in req.body) {
      fields.push(
        key === "purchasedAt"
          ? "purchased_at = ?"
          : key === "expiresAt"
            ? "expires_at = ?"
            : `${key} = ?`
      );
      values.push(req.body[key]);
    }
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

  try {
    await pool.query(
      `UPDATE pantry_items SET ${fields.join(", ")} WHERE id = ?`,
      [...values, id]
    );

    const [rows] = await pool.query(
      `SELECT id, user_id AS userId, name, category, quantity, unit,
              purchased_at AS purchasedAt, expires_at AS expiresAt, status, notes
       FROM pantry_items
       WHERE id = ?`,
      [id]
    );

    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("Error updating pantry item:", err);
    res.status(500).json({ error: "Failed to update pantry item" });
  }
});

// Delete pantry item
app.delete("/api/pantry/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid id" });
  try {
    const [result] = await pool.query(`DELETE FROM pantry_items WHERE id = ?`, [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Not found" });
    res.status(204).end();
  } catch (err) {
    console.error("Error deleting pantry item:", err);
    res.status(500).json({ error: "Failed to delete pantry item" });
  }
});

// Consume/decrement pantry item
app.post("/api/pantry/:id/consume", async (req, res) => {
  const id = Number(req.params.id);
  const { amount = 1 } = req.body || {};
  if (!id || amount <= 0) return res.status(400).json({ error: "Invalid request" });
  try {
    const [rows] = await pool.query(
      `SELECT quantity FROM pantry_items WHERE id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    const currentQty = Number(rows[0].quantity) || 0;
    if (currentQty <= 0) {
      return res.status(400).json({ error: "Item quantity already zero" });
    }
    const newQty = Math.max(0, currentQty - amount);
    const newStatus = newQty === 0 ? "consumed" : "fresh";

    await pool.query(
      `UPDATE pantry_items SET quantity = ?, status = ? WHERE id = ?`,
      [newQty, newStatus, id]
    );

    await pool.query(
      `INSERT INTO events (user_id, pantry_item_id, type) VALUES (?, ?, ?)`,
      [1, id, "used"]
    );

    res.json({ id, quantity: newQty, status: newStatus });
  } catch (err) {
    console.error("Error consuming pantry item:", err);
    res.status(500).json({ error: "Failed to consume pantry item" });
  }
});

// List recipes
app.get("/api/recipes", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, ingredients, steps, tags
       FROM recipes
       ORDER BY id DESC`
    );
    const parsed = rows.map((r) => ({
      ...r,
      ingredients: safeParseJson(r.ingredients),
      steps: safeParseJson(r.steps),
      tags: safeParseJson(r.tags),
    }));
    res.json(parsed);
  } catch (err) {
    console.error("Error fetching recipes:", err);
    res.status(500).json({ error: "Failed to fetch recipes" });
  }
});

// Analytics summary (current month)
app.get("/api/analytics/summary", async (req, res) => {
  try {
    // current month range
    const [purchasedTop] = await pool.query(
      `SELECT i.name, COUNT(*) AS count
       FROM events e
       JOIN pantry_items i ON e.pantry_item_id = i.id
       WHERE e.type = 'added'
         AND e.created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
         AND e.created_at < DATE_FORMAT(DATE_ADD(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m-01')
       GROUP BY i.name
       ORDER BY count DESC
       LIMIT 5`
    );

    const [usedTop] = await pool.query(
      `SELECT i.name, COUNT(*) AS count
       FROM events e
       JOIN pantry_items i ON e.pantry_item_id = i.id
       WHERE e.type IN ('used','consumed')
         AND e.created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
         AND e.created_at < DATE_FORMAT(DATE_ADD(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m-01')
       GROUP BY i.name
       ORDER BY count DESC
       LIMIT 5`
    );

    const [expiredCountRows] = await pool.query(
      `SELECT COUNT(*) AS expiredCount
       FROM events
       WHERE type = 'expired'
         AND created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
         AND created_at < DATE_FORMAT(DATE_ADD(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m-01')`
    );

    const expiredCount = expiredCountRows?.[0]?.expiredCount || 0;

    // Unused: items added this month with no used/expired event
    const [unusedRows] = await pool.query(
      `SELECT COUNT(*) AS unusedCount
       FROM pantry_items i
       WHERE i.purchased_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
         AND i.purchased_at < DATE_FORMAT(DATE_ADD(CURRENT_DATE(), INTERVAL 1 MONTH), '%Y-%m-01')
         AND NOT EXISTS (
           SELECT 1 FROM events e
           WHERE e.pantry_item_id = i.id
             AND e.type IN ('used','consumed','expired')
         )`
    );

    const unusedCount = unusedRows?.[0]?.unusedCount || 0;

    res.json({
      purchasedTop,
      usedTop,
      expiredCount,
      unusedCount,
    });
  } catch (err) {
    console.error("Error fetching analytics summary:", err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

function safeParseJson(value) {
  if (!value) return [];
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend listening on ${PORT}`));
