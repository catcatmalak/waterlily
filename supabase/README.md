# Supabase setup for Water Lily

This folder contains the database setup for the shared community features.

## What it enables

- Separate public discussion rooms for each discussion topic.
- Reader answers visible to other visitors.
- Shared poll totals without exposing individual votes.
- Anonymous reader sessions, so the site does not need to collect email addresses.
- Basic posting cooldown and a report queue for moderation.

## Account ownership

If the site maintainer is under 18, a parent or legal guardian should create and own the Supabase project and accept the service terms. The maintainer can help configure the project with their supervision.

## Setup sequence

1. Have the adult project owner create a Supabase project.
2. In Authentication settings, enable **Anonymous Sign-Ins**.
3. Open SQL Editor and run the complete `setup.sql` file.
4. Copy the project URL and the **publishable key** from the project API settings.
5. Put those two public values into the site's Supabase configuration when the front-end integration is ready.

Never put a Supabase **secret** key or **service_role** key into the website or send it in chat. The browser only needs the publishable key, with the row-level security rules in this SQL file.

## Privacy and moderation

Readers should use pseudonyms only. Do not post real names, email addresses, phone numbers, school/work details, photos, or location. Anonymous sessions are stored in the visitor's browser; if they clear browser data or change device, they may lose access to that temporary identity.

Reports are stored in `content_reports`. Review them in the Supabase dashboard and set `is_visible = false` for content that should no longer appear publicly. The project owner remains responsible for moderation.
