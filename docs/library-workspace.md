# Library workspace

Open `#/notifications`, `#/feedback` or `#/settings` from the library header and navigation.

Guest preferences and private review drafts stay on the current device. Signed-in preferences, drafts and notification read state are saved through Supabase Auth user metadata. Email sign-in requires the project's email authentication configuration. A failed cloud save is reported in the workspace.

The notification centre collects real non-demo catalogue highlights, published announcements, signed-in request and appointment updates, and study reminders. It refreshes while the library header or workspace is open. Study reminders use the study suite's saved schedule. No background push or email delivery is provided by this module.

Review submission and moderation expect a `reviews` table with `id`, `user_id`, `title`, `rating`, `body`, `status` and `created_at` columns. The moderation tab is shown for sessions whose app metadata role is `admin`. The backend must independently authorize management operations. The connected project had no public tables at inspection time, so live review submission, moderation and the library/request notification feeds are not provisioned or verified. Private drafts remain available.

Notification sources expect the existing library tables and a published `announcements` feed. The workspace language selector translates its main controls into English or Hindi. Other library pages retain their existing language.
