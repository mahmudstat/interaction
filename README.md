# Stat Mania Interaction

A message board built with Quarto and Supabase, served by GitHub Pages from `docs/`.

## Setup (once)
1. Supabase SQL Editor: run `supabase/schema.sql`, then `supabase/002_unique_names.sql`.
2. Supabase Authentication, Email provider: turn off "Confirm email".
3. GitHub Settings, Pages: deploy from branch `main`, folder `/docs`.

## Update the site
    quarto render
    git add -A && git commit -m "Update site" && git push
