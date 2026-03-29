# Habit Tracker API — Route Reference

Base URL: `http://localhost:3000/api`

All protected routes require: `Authorization: Bearer <token>`

All responses follow the envelope: `{ success, data, meta? }` or `{ success, error: { code, message, details? } }`

---

## AUTH — `/api/auth`

### POST /api/auth/register
Create a new user account.
- **Auth**: No
- **Body**:
```json
{
  "email": "user@example.com",
  "password": "Secret1234",
  "name": "Jane Doe",
  "timezone": "America/New_York"
}
```
- **Response 201**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "user": { "id": "uuid", "email": "user@example.com", "name": "Jane Doe", "timezone": "America/New_York", "created_at": "..." }
  }
}
```

---

### POST /api/auth/login
- **Auth**: No
- **Body**: `{ "email": "...", "password": "..." }`
- **Response 200**: Same shape as /register

---

### GET /api/auth/me
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": { <user object> } }`

---

### PUT /api/auth/me
- **Auth**: Yes
- **Body**: `{ "name": "New Name", "timezone": "UTC" }` (one or both)
- **Response 200**: `{ "success": true, "data": { <updated user> } }`

---

### PUT /api/auth/me/password
- **Auth**: Yes
- **Body**: `{ "currentPassword": "...", "newPassword": "NewPass1" }`
- **Response 200**: `{ "success": true, "data": { "message": "Password updated successfully" } }`

---

### POST /api/auth/logout
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": { "message": "Logged out successfully" } }`

---

## HABITS — `/api/habits`

### GET /api/habits
- **Auth**: Yes
- **Query**: `category_id`, `is_active` (bool), `frequency_type`
- **Response 200**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid", "title": "Morning Meditation", "frequency_type": "daily",
      "category_name": "Mind & Learning", "is_active": true, ...
    }
  ]
}
```

---

### GET /api/habits/today ⭐ Most-used endpoint
- **Auth**: Yes
- **Response 200**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Morning Meditation",
      "color": "#6366f1",
      "icon": "🧘",
      "category": { "id": "uuid", "name": "Mind & Learning", "color": "#6366f1", "icon": "book" },
      "current_streak": 14,
      "is_completed_today": false,
      "today_checkin": null
    },
    {
      "id": "uuid2",
      "title": "30-min Workout",
      "current_streak": 7,
      "is_completed_today": true,
      "today_checkin": { "id": "uuid", "status": "completed", "note": null }
    }
  ]
}
```
> Incomplete habits appear first, ordered by streak descending.

---

### POST /api/habits
- **Auth**: Yes
- **Body**:
```json
{
  "title": "Read 20 Pages",
  "frequency_type": "daily",
  "category_id": "uuid-optional",
  "target_count": 1,
  "color": "#8b5cf6",
  "icon": "📚",
  "start_date": "2025-01-01"
}
```
For `frequency_type: "custom"`, `frequency_days` is required, e.g. `[1, 3, 5]` for Mon/Wed/Fri.
- **Response 201**: `{ "success": true, "data": { <habit> } }`

---

### GET /api/habits/:id
- **Auth**: Yes
- **Response 200**: Habit with `is_completed_today`, `today_checkin`, `current_streak`, `longest_streak`

---

### PUT /api/habits/:id
- **Auth**: Yes
- **Body**: Any updatable fields (title, description, color, icon, frequency_type, frequency_days, etc.)
- **Response 200**: `{ "success": true, "data": { <updated habit> } }`

---

### DELETE /api/habits/:id
- **Auth**: Yes
- **Effect**: Soft delete — sets `is_active = false`
- **Response 200**: `{ "success": true, "data": { "message": "..." } }`

---

### PUT /api/habits/:id/pause
- **Auth**: Yes
- **Effect**: Toggles `is_paused` (paused habits don't appear in /today and don't break streaks)
- **Response 200**: `{ "success": true, "data": { <habit with new is_paused> } }`

---

## CHECK-INS — `/api/checkins`

### POST /api/checkins
- **Auth**: Yes
- **Body**:
```json
{
  "habit_id": "uuid",
  "checked_date": "2025-03-14",
  "status": "completed",
  "note": "Felt great today!"
}
```
> `status` must be `completed | skipped | failed`. `checked_date` cannot be in the future.
> Upserts (if a check-in already exists for that date, it is updated).
> Automatically recalculates streak.
- **Response 201**:
```json
{
  "success": true,
  "data": {
    "checkin": { "id": "uuid", "habit_id": "...", "checked_date": "2025-03-14", "status": "completed", ... },
    "streak":  { "current_streak": 15, "longest_streak": 21, ... }
  }
}
```

---

### PUT /api/checkins/:id
- **Auth**: Yes
- **Body**: `{ "status": "skipped", "note": "Was sick" }`
- **Response 200**: Same shape as POST, with updated checkin + recalculated streak

---

### DELETE /api/checkins/:id
- **Auth**: Yes
- **Effect**: Deletes check-in and recalculates streak
- **Response 200**: `{ "success": true, "data": { "streak": { ... } } }`

---

### GET /api/checkins/habit/:habitId
- **Auth**: Yes
- **Query**: `page` (default 1), `limit` (default 30), `from` (YYYY-MM-DD), `to` (YYYY-MM-DD)
- **Response 200**:
```json
{
  "success": true,
  "data": [ { "id": "...", "checked_date": "2025-03-14", "status": "completed", "note": null } ],
  "meta": { "total": 45, "page": 1, "limit": 30, "pages": 2 }
}
```

---

### GET /api/checkins/calendar/:habitId
- **Auth**: Yes
- **Query**: `year` (default current), `month` (1-12, default current)
- **Response 200**:
```json
{
  "success": true,
  "data": [
    { "date": "2025-03-01", "status": "completed" },
    { "date": "2025-03-02", "status": "missed" },
    { "date": "2025-03-03", "status": "not_due" },
    { "date": "2025-03-14", "status": "future" }
  ]
}
```
> Status values: `completed | skipped | failed | missed | not_due | future`

---

## STREAKS — `/api/streaks`

### GET /api/streaks
- **Auth**: Yes
- **Response 200**:
```json
{
  "success": true,
  "data": [
    { "habit_id": "uuid", "title": "Morning Meditation", "current_streak": 14, "longest_streak": 30, "last_checkin_date": "2025-03-13" }
  ]
}
```

---

### GET /api/streaks/:habitId
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": { <single streak object> } }`

---

### POST /api/streaks/recalculate/:habitId
- **Auth**: Yes
- **Effect**: Recalculates streak from full check-in history
- **Response 200**: `{ "success": true, "data": { "current_streak": 14, "longest_streak": 30, ... } }`

---

## REMINDERS — `/api/reminders`

### GET /api/reminders
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": [ { "id": "...", "remind_time": "07:30:00", "days_of_week": [1,2,3,4,5], "is_active": true, "habit_title": "..." } ] }`

---

---

## 🔕 Notification Module
Base URL: `/api/notifications`

### 1. Get Notification Preferences
`GET /preferences` (Auth Required)

Returns the current notification toggles for the user.

**Success Response (200 OK)**
```json
{
  "success": true,
  "data": {
    "reminder_enabled": true,
    "streak_emails": true,
    "weekly_summary": true
  }
}
```

### 2. Update Notification Preferences
`PUT /preferences` (Auth Required)

Update one or more notification settings.

**Request Body**
```json
{
  "reminder_enabled": true,
  "streak_emails": false,
  "weekly_summary": true
}
```

**Success Response (200 OK)**
```json
{
  "success": true,
  "data": {
    "reminder_enabled": true,
    "streak_emails": false,
    "weekly_summary": true
  }
}
```

### 3. Get Notification Log
`GET /log` (Auth Required)

Retrieves the last 30 notification records for the user (reminders, milestones, etc.).

**Success Response (200 OK)**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "reminder",
      "status": "sent",
      "sent_at": "2024-03-20T10:00:00Z",
      "metadata": { "incompleteHabits": ["Drink Water"] },
      "habit_title": null
    }
  ]
}
```

### POST /api/reminders
- **Auth**: Yes
- **Body**:
```json
{
  "habit_id": "uuid",
  "remind_time": "07:30",
  "days_of_week": [1, 2, 3, 4, 5],
  "message": "Time to meditate!"
}
```
- **Response 201**: `{ "success": true, "data": { <reminder> } }`

---

### PUT /api/reminders/:id
- **Auth**: Yes
- **Body**: Any of `remind_time`, `days_of_week`, `message`, `is_active`
- **Response 200**: `{ "success": true, "data": { <updated reminder> } }`

---

### DELETE /api/reminders/:id
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": { "message": "Reminder deleted" } }`

---

### PUT /api/reminders/:id/toggle
- **Auth**: Yes
- **Effect**: Flips `is_active`
- **Response 200**: `{ "success": true, "data": { <reminder with new is_active> } }`

---

## CATEGORIES — `/api/categories`

### GET /api/categories
- **Auth**: Yes
- **Response 200**: `{ "success": true, "data": [ { "id": "...", "name": "Health", "color": "#22c55e", "icon": "dumbbell", "habit_count": 3 } ] }`

---

### POST /api/categories
- **Auth**: Yes
- **Body**: `{ "name": "Health & Fitness", "color": "#22c55e", "icon": "dumbbell" }`
- **Response 201**: `{ "success": true, "data": { <category> } }`

---

### PUT /api/categories/:id
- **Auth**: Yes
- **Body**: Any of `name`, `color`, `icon`
- **Response 200**: `{ "success": true, "data": { <updated category> } }`

---

### DELETE /api/categories/:id
- **Auth**: Yes
- **Effect**: Deletes category; associated habits become uncategorized (`category_id = null`)
- **Response 200**: `{ "success": true, "data": { "message": "Category deleted successfully" } }`

---

## COMMON ERROR RESPONSES

| HTTP Code | error.code | Cause |
|-----------|------------|-------|
| 400 | `VALIDATION_ERROR` | Joi schema failure |
| 401 | `UNAUTHORIZED` | Missing or invalid JWT |
| 401 | `TOKEN_EXPIRED` | JWT has expired |
| 404 | `NOT_FOUND` | Resource doesn't exist or doesn't belong to user |
| 409 | `CONFLICT` | Unique constraint violation (e.g. duplicate email) |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

**Example error response**:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request body validation failed",
    "details": [
      { "field": "email", "message": "Must be a valid email address" },
      { "field": "password", "message": "Password must contain at least one number" }
    ]
  }
}
```
