# InterviewIQ

InterviewIQ is a responsive interview-practice app built with React, Vite, Tailwind CSS, Supabase, Gemini, Recharts, and Lucide.

The interface uses a light, professional career-platform style with Inter typography, navy and blue accents, an off-white canvas, and responsive dashboard navigation. The workspace includes dashboard, interviews, question bank, resume analyzer, performance analytics, learning roadmap, and account settings.

## Run locally

1. Install Node.js 20+ and the Supabase CLI.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Link the Supabase project and apply both migrations:

   ```sh
   supabase link --project-ref your-project-ref
   supabase db push
   ```

   The migrations create the application tables and compatibility columns, indexes, student/admin roles, owner-scoped RLS rules, three private Storage buckets, and the per-user AI rate-limit function.
5. In Supabase Authentication, configure your site URL and allowed redirect URLs for your local and production app, and enable email confirmation for verified account registration.
6. Set the server-only AI secret and deploy the Edge Functions:

   ```sh
   supabase secrets set GEMINI_API_KEY=your-key
   supabase functions deploy generate-interview
   supabase functions deploy evaluate-answer
   supabase functions deploy generate-followup
   supabase functions deploy generate-report
   supabase functions deploy resume-analyzer
   supabase functions deploy interview-ai
   ```

   `interview-ai` is a retired compatibility endpoint; deploy it to disable an older deployment. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. Never put the Gemini key in a `VITE_` variable or browser code.
7. Run `npm run dev`.

The private buckets are `profile-images`, `resumes`, and `interview-reports`. Storage object paths are user-ID-prefixed and protected by Storage RLS. AI Edge Functions validate the caller's Supabase session, use caller-scoped database access, validate model output, and enforce a limit of 15 AI requests per user per minute. Resume processing requires an explicit consent flag. Admin access can only be granted explicitly from the Supabase SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'admin@example.com';
```

The admin panel is restricted by database role checks; changing a role through the client is not permitted.

## What works

- Landing page, responsive workspace, theme toggle, email sign-up/sign-in, email verification, password reset, and profile settings.
- Configurable, dynamically generated mock interviews; text answers; browser voice dictation and speech synthesis where supported; pause/resume; per-answer evaluation; contextual follow-ups; persistent sessions and reports.
- Dashboard metrics, saved-result charts, history, a daily challenge, streaks and earned practice milestones, plus downloadable PDF reports.
- Curated question bank with bookmarks, admin question management, and an admin usage overview.
- Resume-based question generation and a role-focused AI resume review accept PDF files only and require explicit consent. Resume uploads and extracted role-relevant text are private and user-scoped.
- Profile photos and generated PDF reports use private Supabase Storage buckets; downloading a report also saves a private copy and its storage path to the interview result.

AI actions require an authenticated session and validate input/output at their dedicated Edge Function. Gemini credentials remain on the server. AI scores are practice feedback, not hiring decisions or measurements of emotion/personality.

The app connects directly to Supabase from React using the official JavaScript client. There is no separate API server. A connected Supabase project, applied migrations, deployed Edge Functions, and configured Auth redirect URLs are required for live end-to-end operation; build checks alone do not validate project credentials or remote RLS policies.
