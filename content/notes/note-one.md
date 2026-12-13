---
image: /images/tiles/queue.svg
title: "Message queues and Celery"
summary: "How to move slow work out of a request and run it in the background."
date: 2026-12-12
---

## What is a message queue?

A message queue holds tasks until something is ready to process them. One part of the app **adds** a message, and another part **picks it up** later. RabbitMQ and Redis are common choices.

## What is Celery?

Celery is a Python library for running background tasks. It does not store messages itself. It needs a **broker**, such as RabbitMQ or Redis, to hold them.

## How it works

![A client submits a task to the message broker, a Celery worker pulls and runs it, saves the result to the result backend, and the client checks the status using the task id.](/images/celery-flow.svg)

## Example

A FastAPI app queues jobs in RabbitMQ, a Celery worker runs them and MongoDB stores the results.

### celery_app.py

Celery setup, used by both the API and the worker.

```python
import os

from celery import Celery

app = Celery(
    "jobs",
    broker=os.environ.get("CELERY_BROKER_URL", "amqp://guest:guest@localhost:5672//"),
    backend=os.environ.get("CELERY_RESULT_BACKEND", "mongodb://localhost:27017/jobs_db"),
    include=["tasks"],
)

app.conf.update(
    # RabbitMQ confirms that it received each message
    broker_transport_options={"confirm_publish": True},
    broker_connection_retry_on_startup=True,
    # Ack after the job finishes, so a crashed worker does not lose it
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_track_started=True,
    # Keep results in MongoDB permanently
    result_expires=None,
)
```

### tasks.py

The jobs the worker runs.

```python
import logging
import time

from celery_app import app

log = logging.getLogger(__name__)

# A job can run twice (for example after a crash), so keep real jobs safe to repeat.


@app.task(autoretry_for=(ConnectionError,), retry_backoff=True, max_retries=3)
def send_email(to: str, subject: str) -> dict:
    log.info("Sending email to %s", to)
    time.sleep(15)  # replace with your real code
    return {"sent_to": to, "subject": subject}


@app.task
def generate_report(report_id: int) -> dict:
    log.info("Generating report %s", report_id)
    time.sleep(15)  # replace with your real report code
    return {"report_id": report_id, "status": "ready"}
```

### main.py

The API that queues jobs and reports their status.

```python
from celery.result import AsyncResult
from fastapi import FastAPI
from pydantic import BaseModel

from celery_app import app as celery_app
from tasks import generate_report, send_email

api = FastAPI(title="Celery demo")


class EmailJob(BaseModel):
    to: str
    subject: str


class ReportJob(BaseModel):
    report_id: int


@api.post("/jobs/email", status_code=202)
def queue_email(job: EmailJob):
    result = send_email.delay(job.to, job.subject)
    return {"job_id": result.id}


@api.post("/jobs/report", status_code=202)
def queue_report(job: ReportJob):
    result = generate_report.delay(job.report_id)
    return {"job_id": result.id}


@api.get("/jobs/{job_id}")
def job_status(job_id: str):
    # An unknown id also shows as PENDING
    result = AsyncResult(job_id, app=celery_app)
    response = {"job_id": job_id, "status": result.status}
    if result.successful():
        response["result"] = result.result
    elif result.failed():
        response["error"] = str(result.result)
    return response


if __name__ == "__main__":
    import uvicorn

    # For running on your own machine. Docker Compose starts uvicorn itself.
    uvicorn.run("main:api", host="127.0.0.1", port=8000, reload=True)
```

### pyproject.toml

Dependencies, managed with Poetry.

```toml
[project]
name = "celery-demo"
version = "0.1.0"
description = "FastAPI, RabbitMQ and Celery demo"
requires-python = ">=3.12,<4.0"
dependencies = [
    "fastapi>=0.115,<1",
    "uvicorn>=0.34,<1",
    "celery[mongodb]>=5.5,<6",
]

[tool.poetry]
# This is an app, not a library, so Poetry only installs the dependencies
package-mode = false

[build-system]
requires = ["poetry-core>=2,<3"]
build-backend = "poetry.core.masonry.api"
```

### Dockerfile

One image for the API and the worker.

```dockerfile
FROM python:3.12-slim
WORKDIR /app

# Put the dependencies in /app/.venv, apart from Poetry itself
ENV POETRY_VIRTUALENVS_IN_PROJECT=true \
    POETRY_NO_INTERACTION=1 \
    PATH="/app/.venv/bin:$PATH"

RUN pip install --no-cache-dir "poetry>=2,<3"

# Copied first, so dependencies are reinstalled only when these files change
COPY pyproject.toml poetry.lock* ./
RUN poetry install --only main

COPY . .
RUN useradd --create-home appuser
USER appuser
```

### docker-compose.yml

Runs the API, worker, RabbitMQ and MongoDB.

```yaml
x-app: &app
  build: .
  image: celery-demo-app
  environment:
    CELERY_BROKER_URL: amqp://${RABBITMQ_USER}:${RABBITMQ_PASSWORD}@rabbitmq:5672//
    CELERY_RESULT_BACKEND: mongodb://${MONGO_USER}:${MONGO_PASSWORD}@mongo:27017/jobs_db?authSource=admin
  depends_on:
    rabbitmq:
      condition: service_healthy
    mongo:
      condition: service_healthy

services:
  api:
    <<: *app
    command: uvicorn main:api --host 0.0.0.0 --port 8000
    ports: ["127.0.0.1:8000:8000"]

  worker:
    <<: *app
    command: celery -A celery_app worker --loglevel=info --concurrency=${WORKER_CONCURRENCY:-2}
    restart: on-failure
    deploy:
      replicas: ${WORKER_COUNT:-1}

  rabbitmq:
    image: rabbitmq:4.1-management
    environment:
      RABBITMQ_DEFAULT_USER: ${RABBITMQ_USER}
      RABBITMQ_DEFAULT_PASS: ${RABBITMQ_PASSWORD}
    ports: ["127.0.0.1:5672:5672", "127.0.0.1:15672:15672"]
    volumes: ["rabbitmq-data:/var/lib/rabbitmq"]
    hostname: rabbitmq
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "check_port_connectivity"]
      interval: 10s
      timeout: 10s
      retries: 10

  mongo:
    image: mongo:8
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${MONGO_USER}
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    ports: ["127.0.0.1:27018:27017"]
    volumes: ["mongo-data:/data/db"]
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping')"]
      interval: 10s
      timeout: 10s
      retries: 10

volumes:
  rabbitmq-data:
  mongo-data:
```

### .env.example

Copy to `.env` and change the passwords.

```ini
# Copy to .env and change the password. Use letters, numbers and hyphens only.
RABBITMQ_USER=appuser
RABBITMQ_PASSWORD=change-me
WORKER_COUNT=1
WORKER_CONCURRENCY=2
MONGO_USER=appuser
MONGO_PASSWORD=change-me
```

### Run it

```bash
docker compose up --build
```

Then open `http://localhost:8000/docs` to add a job. The worker starts with `celery -A celery_app worker`, as set in the Compose file.

## When to use it

- Sending emails or notifications
- Generating reports
- Calling slow third-party APIs
- Scheduled jobs, using Celery Beat

## Trade-offs

- **Good:** faster responses, automatic retries, and you can add more workers
- **Cost:** a broker and workers to run and monitor
- **Watch out:** a task can sometimes run twice, so make it safe to repeat
