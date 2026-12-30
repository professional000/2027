
# My 2027 Private Diary

Personal 2027 Diary Calendar PWA.

## Setup

1. Create a GitHub repository.
2. Upload all project files to the repository root.
3. Open app.js.
4. Replace PASTE_YOUR_PUBLISHABLE_KEY_HERE with your Supabase Publishable Key.
5. Run supabase-setup.sql in Supabase SQL Editor.
6. Confirm the diary-photos bucket exists and is private.
7. Enable GitHub Pages from Settings > Pages.
8. Open the published website.
9. Create your account and verify your email if required.

## Security

- Use only the Supabase Publishable Key in app.js.
- Never use the Secret Key or service_role key in browser code.
- Diary entries use Row Level Security.
- Photos are stored in a private bucket under the account UID.

## Current limitations

Government holiday dates, daily Rasi Palan and live Panchangam data are not yet connected.

Logo, home photo and month backgrounds are currently stored in browser-local storage, not cloud backup.

Photo compression targets approximately 100 KB, but the final size is not guaranteed.

Background reminders when the app is closed are not implemented.
