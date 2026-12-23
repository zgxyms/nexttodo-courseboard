# CourseBoard

Manage teaching weeks, class schedules, odd/even or custom weeks, one-off changes, and class reminders. Create native NextTodo tasks for homework and exams.

## How to use

1. In NextTodo, open Settings → Plugins → Add plugin → Install from GitHub and enter `zgxyms/nexttodo-courseboard`. Alternatively download `plugin.zip` from [Releases](https://github.com/zgxyms/nexttodo-courseboard/releases/latest) and install from file. Requires NextTodo plugin API 1.4 or later.
2. Open Timetable from the sidebar or page menu. Create a semester with the Monday of week one and its length.
3. Add one course series for each recurring weekly time slot, including room, teacher, week pattern, color, and reminder.
4. Browse weeks or select a day on a narrow screen. Select a class to reschedule, cancel, restore, edit the series or add coursework.
5. Open coursework tasks in NextTodo to edit or complete them.

## FAQ

- Sync uses your ordinary NextTodo account or cloud-drive sync. No external network or other-folder access is required.
- Native reminders depend on NextTodo and system notification permissions. The web version does not have native notifications.
- Semester dates and length are locked after adding courses; create another semester to start fresh.
- This is a trial release with automated tests, but the actual NextTodo clients have not yet been tested on all platforms. Report problems in Issues.
- Installing from GitHub instead of a file changes the plugin ID. Existing file-installed course data will not migrate automatically; keep a backup and avoid creating duplicate sessions.
- NextTodo keeps visible calendar and coursework tasks after uninstalling. Delete generated course series first if you also want to remove their sessions.
- Avoid simultaneous offline edits to the same series. Saving a series again reconciles duplicated sessions.

