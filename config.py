# config.py - Supabase Configuration
# Replace these placeholder strings with your actual Supabase project credentials.
# In Supabase Dashboard: Project Settings -> API -> Project URL & Project API Keys (anon public)

import os

_raw_url = os.environ.get("SUPABASE_URL", "paste-your-url-here")
# Normalize project URL: strip /rest/v1 suffix if present so standard clients connect to root
if _raw_url and _raw_url != "paste-your-url-here":
    SUPABASE_URL = _raw_url.split("/rest/v1")[0].rstrip("/")
else:
    SUPABASE_URL = _raw_url

SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "paste-your-anon-key-here")
