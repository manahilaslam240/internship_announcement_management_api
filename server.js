import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const supabaseUrl = process.env.Superbase_url;
const supabaseAnonKey = process.env.Superbase_key;

// Creates a Supabase client per request, passing the user's Bearer token so RLS works
function getSupabaseClient(req) {
  const authHeader = req.headers.authorization;
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: authHeader ? { Authorization: authHeader } : {},
    },
  });
}

// Structured JSON error helper
function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
}

const VALID_PRIORITIES = ["low", "normal", "high", "urgent"];
const VALID_STATUSES = ["draft", "published", "archived"];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 1. CREATE Announcement (POST /announcements)
app.post("/announcements", async (req, res) => {
  const { title, body, track, batch, priority = "normal", status = "draft" } = req.body;

  if (!title?.trim() || !body?.trim() || !track?.trim() || !batch?.trim()) {
    return sendError(res, 400, "VALIDATION_ERROR", "title, body, track, and batch are required.");
  }
  if (!VALID_PRIORITIES.includes(priority)) {
    return sendError(res, 400, "VALIDATION_ERROR", "priority must be low, normal, high, or urgent.");
  }
  if (!VALID_STATUSES.includes(status)) {
    return sendError(res, 400, "VALIDATION_ERROR", "status must be draft, published, or archived.");
  }

  const supabase = getSupabaseClient(req);
  const { data, error } = await supabase
    .from("internship_announcements")
    .insert([{
      title: title.trim(),
      body: body.trim(),
      track: track.trim(),
      batch: batch.trim(),
      priority,
      status,
    }])
    .select()
    .single();

  if (error) {
    const statusCode = error.code === "42501" ? 403 : 400;
    return sendError(res, statusCode, "DATABASE_ERROR", error.message);
  }

  return res.status(201).json({ success: true, data });
});

// 2. LIST & FILTER Announcements (GET /announcements)
app.get("/announcements", async (req, res) => {
  const { track, batch, priority, status } = req.query;
  const supabase = getSupabaseClient(req);

  let query = supabase
    .from("internship_announcements")
    .select("*")
    .order("created_time", { ascending: false });

  if (track) query = query.eq("track", track);
  if (batch) query = query.eq("batch", batch);
  if (priority) query = query.eq("priority", priority);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;

  if (error) return sendError(res, 400, "QUERY_ERROR", error.message);
  return res.status(200).json({ success: true, count: data.length, data });
});

// 3. FETCH SINGLE Announcement (GET /announcements/:id)
app.get("/announcements/:id", async (req, res) => {
  const { id } = req.params;
  if (!UUID_REGEX.test(id)) {
    return sendError(res, 400, "INVALID_ID", "Announcement ID must be a valid UUID.");
  }

  const supabase = getSupabaseClient(req);
  const { data, error } = await supabase
    .from("internship_announcements")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) return sendError(res, 400, "QUERY_ERROR", error.message);
  if (!data) return sendError(res, 404, "NOT_FOUND", "Announcement not found.");

  return res.status(200).json({ success: true, data });
});

// 4. UPDATE or ARCHIVE Announcement (PATCH /announcements/:id)
app.patch("/announcements/:id", async (req, res) => {
  const { id } = req.params;
  if (!UUID_REGEX.test(id)) {
    return sendError(res, 400, "INVALID_ID", "Announcement ID must be a valid UUID.");
  }

  const updates = { updated_time: new Date().toISOString() };
  const { title, body, track, batch, priority, status } = req.body;

  if (title !== undefined) {
    if (!title.trim()) return sendError(res, 400, "VALIDATION_ERROR", "title cannot be empty.");
    updates.title = title.trim();
  }
  if (body !== undefined) {
    if (!body.trim()) return sendError(res, 400, "VALIDATION_ERROR", "body cannot be empty.");
    updates.body = body.trim();
  }
  if (track !== undefined) updates.track = track.trim();
  if (batch !== undefined) updates.batch = batch.trim();
  if (priority !== undefined) {
    if (!VALID_PRIORITIES.includes(priority)) {
      return sendError(res, 400, "VALIDATION_ERROR", "Invalid priority value.");
    }
    updates.priority = priority;
  }
  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      return sendError(res, 400, "VALIDATION_ERROR", "Invalid status value.");
    }
    updates.status = status;
  }

  if (Object.keys(updates).length === 1) {
    return sendError(res, 400, "VALIDATION_ERROR", "No valid fields provided for update.");
  }

  const supabase = getSupabaseClient(req);
  const { data, error } = await supabase
    .from("internship_announcements")
    .update(updates)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    const statusCode = error.code === "42501" ? 403 : 400;
    return sendError(res, statusCode, "UPDATE_ERROR", error.message);
  }
  if (!data) return sendError(res, 404, "NOT_FOUND", "Announcement not found or access denied.");

  return res.status(200).json({ success: true, data });
});

// 5. DELETE Announcement (DELETE /announcements/:id)
app.delete("/announcements/:id", async (req, res) => {
  const { id } = req.params;
  if (!UUID_REGEX.test(id)) {
    return sendError(res, 400, "INVALID_ID", "Announcement ID must be a valid UUID.");
  }

  const supabase = getSupabaseClient(req);
  const { data, error } = await supabase
    .from("internship_announcements")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    const statusCode = error.code === "42501" ? 403 : 400;
    return sendError(res, statusCode, "DELETE_ERROR", error.message);
  }
  if (!data) return sendError(res, 404, "NOT_FOUND", "Announcement not found or access denied.");

  return res.status(200).json({ success: true, message: "Announcement deleted.", data });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
