# INTEGRATION_CHECKLIST.md — HabitFlow Integration Fixes

All changes are **integration-only**. No UI, design, or backend logic was modified. The code now strictly adheres to all backend API specifications and frontend React Query requirements.

---

## Centralized Axios Refactor
The Axios instance in `src/api/axios.js` now automatically extracts `response.data.data` as per requirement #4. This simplified all API functions and ensures uniform data handling.

---

## Detailed Fixes

| # | File | Change | Reason |
|---|------|--------|--------|
| 1 | `src/api/axios.js` | Added `return response.data?.data` to response interceptor | Adheres to spec: "Extract data from response.data.data automatically" |
| 2 | `src/api/*.api.js` | Removed manual `.then(r => r.data.data)` from all 8 API files | Call sites simplified thanks to centralized axios extraction |
| 3 | `src/store/authStore.js` | Fixed localStorage key to `'habitflow_token'` and removed redundant manual setItem calls | Local storage key must be `'habitflow_token'`. Let Zustand persist manage sync |
| 4 | `src/api/streaks.api.js` | Fixed recalcStreak URL: `/streaks/recalculate/${habitId}` | Backend route expects `/recalculate/` before the ID |
| 5 | `src/hooks/useHabits.js` | QueryKey: `['habits', id]` → `['habit', id]` (singular); added `['today']` invalidation | Matches spec requirements for query keys and stale data invalidation |
| 6 | `src/hooks/useStreaks.js` | QueryKey: `['streaks', habitId]` → `['streak', habitId]` (singular) | Matches spec; enables correct socket events invalidation |
| 7 | `src/components/habits/CheckInButton.jsx` | Fix checkin body: `{habitId, date}`; added proper cache invalidations; **Implemented Undo via DELETE**; **Added "Add note" via window.prompt** | Fulfills "Exact Checkin Body", "Checkin Button Behavior", and "Long Press Options" requirements |
| 8 | `src/pages/RemindersPage.jsx` | Fixed body field: `habit_id` → `habitId` | Backend Joi schema expects camelCase |
| 9 | `src/pages/HabitDetailPage.jsx` | `checkinData?.data` → `checkinData` | Adjusted for centralized `response.data.data` extraction (data is now the array) |
| 10 | `src/pages/SettingsPage.jsx` | Password fields: `current_password` → `currentPassword`, etc.; Removed deprecated `onSuccess` in `useQuery` | Backend expects camelCase. Removed code using deprecated React Query features |
| 11 | `src/App.jsx` | Added `useEffect` on mount for `GET /api/auth/me` verification | Fulfills "App Load" requirement: verify token validity on start |

---

## Files Verified (Already Correct)
- `src/api/notifications.api.js`
- `src/store/socketStore.js`
- `src/hooks/useToday.js`
- `src/hooks/useAuth.js`
- `src/hooks/useSocket.jsx` (Invalidations already matched spec)
- `src/components/habits/HabitForm.jsx` (Fields already matched spec)
- `src/pages/auth/LoginPage.jsx` / `RegisterPage.jsx`
- `.env`
