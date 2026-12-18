# Internship Announcement Management API

A RESTful backend API built with **Node.js (Express)** and **Supabase (PostgreSQL + Auth + Row-Level Security)** to manage internship announcements across tracks and batches.

---

## Quick Setup Guide

### 1. Install Dependencies
Open a terminal inside the project folder and run:
```bash
npm install
```

### 2. Set Up the Database (Supabase)
1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard, copy the contents of **`schema.sql`**, and click **Run** to create the `internship_announcements` table, grants, and Row-Level Security (RLS) policies.
3. Go to **Authentication -> Users**, create an admin user (e.g., `admin@test.com`), and assign the admin role in the **SQL Editor**:
   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
   WHERE email = 'admin@test.com';
   ```

### 3. Configure Environment Variables
1. Create a file named **`.env`** in the root folder (you can copy **`.env.example`** as a template).
2. Paste your Supabase Project URL and Publishable (`anon`) key from **Project Settings -> Data API / API Keys**:
   ```env
   Superbase_url=https://supabase.co
   Superbase_key=your_supabase_publishable_key
   PORT=3000
   ```
   *(Note: Never use or expose the `service_role` secret key in client-facing or public repositories.)*

### 4. Start the Server
```bash
node server.js
```
The API will run at `http://localhost:3000`.

---

## API Endpoints

| Method | Endpoint | Access | Success Status | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/announcements` | Admin (`Bearer` JWT) | `201 Created` | Create a new announcement |
| `GET` | `/announcements` | Public / Admin | `200 OK` | List & filter (`?track=&batch=&priority=&status=`) |
| `GET` | `/announcements/:id` | Public / Admin | `200 OK` | Fetch a single announcement by UUID |
| `PATCH` | `/announcements/:id` | Admin (`Bearer` JWT) | `200 OK` | Update fields or archive (`{"status": "archived"}`) |
| `DELETE` | `/announcements/:id` | Admin (`Bearer` JWT) | `200 OK` | Delete an announcement |

### Example Create Request (`POST /announcements`)
**Headers:**
```http
Authorization: Bearer <ADMIN_ACCESS_TOKEN>
Content-Type: application/json
```
**Body:**
```json
{
  "title": "Phase 3 Submission Reminder",
  "body": "Submit your Supabase backend project before 19 December.",
  "track": "Backend Development with Supabase",
  "batch": "Batch 03",
  "priority": "high",
  "status": "published"
}
```

### Example Error Payload (`400` / `403` / `404`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "title, body, track, and batch are required."
  }
}
```

---

## Verification & Screenshots
Screenshots verifying the database schema, RLS policies, unauthorized `403` block, and CRUD responses are located in the **`screenshots/`** folder.
