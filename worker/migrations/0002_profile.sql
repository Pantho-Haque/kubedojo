-- A name the learner picks on their profile. NULL = use the name from Google (users.name, refreshed at every sign-in).
ALTER TABLE users ADD COLUMN display_name TEXT;
