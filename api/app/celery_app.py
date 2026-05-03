"""Celery factory. The worker entrypoint imports this module and `tasks` so
all tasks are registered."""

from celery import Celery

from .config import get_settings

_settings = get_settings()

celery = Celery(
    "imageupscalar",
    broker=_settings.redis_url,
    backend=_settings.redis_url,
)
celery.conf.update(
    task_default_queue="default",
    task_routes={"app.tasks.process_job": {"queue": "upscale"}},
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    broker_connection_retry_on_startup=True,
)

# Import side-effect: register tasks
from . import tasks  # noqa: E402,F401
