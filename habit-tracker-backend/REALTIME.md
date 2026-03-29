# 🔌 HabitFlow Real-Time API (Socket.io)

All real-time communication is handled over a persistent WebSocket connection powered by Socket.io.
This document is the authoritative reference for every event, its direction, and its payload shape.

---

## Connection

**Server URL**: `ws://localhost:3000` (or `wss://` in production)

**Authentication**: Every connection MUST send a JWT in the handshake:

```js
const socket = io('http://localhost:3000', {
  auth: { token: 'Bearer <your_jwt_here>' }
});
```

- If the token is missing → `connect_error: MISSING_TOKEN`
- If the token is expired → `connect_error: TOKEN_EXPIRED`
- If the token is invalid → `connect_error: INVALID_TOKEN`

**On successful connect**, the server auto-joins the socket to the user's private room: `user:{userId}`.

---

## Room Naming Convention

| Room | Joined By | Used For |
|---|---|---|
| `user:{userId}` | Server (auto on connect) | All user-specific events |
| `habit:{habitId}` | Client via `subscribe:habit` | Habit-level fine-grained updates |

---

## Events Reference

### Server → Client Events

These are emitted by the backend and received by the React frontend.

---

#### `checkin:updated`
Fired after any check-in write (create, update, or delete) via REST or socket.

```json
{
  "habitId":   "uuid",
  "date":      "2024-03-20",
  "status":    "completed",
  "note":      "Felt great",
  "checkinId": "uuid",
  "deleted":   false
}
```

> `deleted: true` + `status: null` means the check-in was removed.

---

#### `streak:updated`
Fired immediately after every streak recalculation (triggered by any check-in change).

```json
{
  "habitId":         "uuid",
  "currentStreak":   14,
  "longestStreak":   30,
  "lastCheckinDate": "2024-03-20"
}
```

---

#### `streak:milestone`
Fired when a streak hits a milestone (7, 14, 30, 60, or 100 days).
Emitted in addition to `streak:updated`.

```json
{
  "habitId":    "uuid",
  "habitTitle": "Morning Run",
  "streakCount": 30,
  "message":    "A full month! You've built a real habit. 🏆"
}
```

---

#### `habit:created`
Fired after a new habit is successfully created via `POST /api/habits`.

```json
{
  "id":             "uuid",
  "title":          "Drink Water",
  "frequency_type": "daily",
  "color":          "#6366f1",
  "icon":           "💧",
  "is_active":      true,
  "created_at":     "2024-03-20T10:00:00Z"
}
```

---

#### `habit:updated`
Fired after any habit field is updated (via `PATCH /api/habits/:id` or `POST /api/habits/:id/pause`).

```json
{
  "id":        "uuid",
  "title":     "Updated Title",
  "is_paused": true
}
```

---

#### `habit:deleted`
Fired after a habit is soft-deleted (`DELETE /api/habits/:id`).

```json
{
  "habitId": "uuid"
}
```

---

#### `reminder:fired`
Fired by the cron scheduler when a user has incomplete habits in their reminder window.
Emitted even if the user has email reminders disabled — intended for in-app toasts.

```json
{
  "habits": [
    { "id": "uuid", "title": "Drink Water", "streak": 5 },
    { "id": "uuid", "title": "Meditate",    "streak": 0 }
  ],
  "message": "You have 2 habits to check in today!"
}
```

---

#### `notification:new`
Generic event for miscellaneous new notifications (e.g., welcome email sent, etc.).

```json
{
  "type":    "welcome",
  "message": "Welcome to HabitFlow!"
}
```

---

### Client → Server Events

These are emitted by the React frontend and handled by the backend.

---

#### `habit:checkin`
Submit a check-in over the socket without an HTTP request. Faster UX when already connected.

**Payload:**
```json
{
  "habitId": "uuid",
  "date":    "2024-03-20",
  "status":  "completed",
  "note":    "optional note"
}
```

**Response** (emitted back to the user's room):
- On success: `checkin:updated` + `streak:updated`
- On error: `error` event with `{ code, message }`

**Possible error codes:**
| Code | Meaning |
|---|---|
| `VALIDATION_ERROR` | habitId or date missing |
| `FUTURE_DATE` | date is after today |
| `INVALID_STATUS` | status not in `[completed, skipped, failed]` |
| `HABIT_NOT_FOUND` | habit doesn't exist or user doesn't own it |
| `SERVER_ERROR` | unexpected DB error |

---

#### `subscribe:habit`
Join a habit-specific room for real-time updates scoped to one habit.
The server verifies ownership before allowing the join.

**Payload:**
```json
{ "habitId": "uuid" }
```

---

#### `unsubscribe:habit`
Leave the habit-specific room.

**Payload:**
```json
{ "habitId": "uuid" }
```

---

## React Hook (Frontend)

Drop `socket-client-example/useSocket.js` into your React project.

```jsx
import useSocket, { EVENTS } from './useSocket';

function HabitDashboard() {
  const { isConnected, lastEvent, socketCheckin, subscribeToHabit } = useSocket((event, data) => {
    if (event === EVENTS.STREAK_UPDATED) {
      setStreaks(prev => ({ ...prev, [data.habitId]: data.currentStreak }));
    }
    if (event === EVENTS.REMINDER_FIRED) {
      showToast(`⏰ ${data.message}`);
    }
    if (event === EVENTS.STREAK_MILESTONE) {
      showCelebration(`🔥 ${data.streakCount} day streak on ${data.habitTitle}!`);
    }
  });

  const handleCheckin = (habitId) => {
    // Skip the REST API — check in via socket for instant feedback
    socketCheckin({ habitId, date: today, status: 'completed' });
  };

  return <div>WebSocket: {isConnected ? '🟢 Live' : '🔴 Disconnected'}</div>;
}
```

---

## Architecture Notes

- **Zero circular imports**: `rooms.js` holds the `io` singleton; services import `emitToUser` from `rooms.js`, never from `socket.js`.
- **Non-blocking**: All `emitToUser` calls are synchronous (no await) and swallow errors — a socket failure never affects REST API responses.
- **Deduplication**: REST and socket check-ins both go through the same DB upsert + streak recalculation path, so events are always consistent.
- **Auth is mandatory**: Unauthenticated sockets are rejected before any listener is registered.
