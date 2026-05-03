import os
import tempfile

# Use stub backend + a temp local storage dir for tests.
os.environ.setdefault("AI_BACKEND", "stub")
os.environ.setdefault("STORAGE_LOCAL_DIR", tempfile.mkdtemp(prefix="iuk-test-"))
os.environ.setdefault("INTERNAL_API_TOKEN", "test-token")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/0")
