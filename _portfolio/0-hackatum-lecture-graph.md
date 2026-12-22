---
title: "Lecture Graph — A Living Knowledge Map of TUM"
excerpt: "Hackathon project: AI agents turn uploaded lecture slides, exercises and readings into a connected, slide-referenced wiki and concept map. I built the data-processing pipeline; the project grew into my ML Map."
collection: portfolio
context: "Hackathon project · hackaTUM 2026 · team of four"
repos:
  - name: "data-processing"
    url: "https://github.com/hackatum26/data-processing"
    note: "agent pipeline, my main part"
  - name: "frontend"
    url: "https://github.com/hackatum26/frontend"
    note: "interactive map"
  - name: "ML Map"
    note: "built on TUM course exercises, which aren't public"
    private: true
---

Built at **hackaTUM 2026** (November 2026) with a team of four. The idea: every
lecture teaches its concepts in isolation, so **connect TUM's courses into one
living knowledge map**, written only from the professors' own material, with
every statement linked back to the slide it came from, and reviewed by the
professors themselves.

**My part: the data-processing pipeline** ([hackatum26/data-processing](https://github.com/hackatum26/data-processing))

- A professor uploads a lecture (slides, optionally an exercise sheet or exam and
  additional reading) for a course; a worker picks it up from an S3 queue bucket.
- LLM agents (AWS Bedrock) find the lecture's structure, write detailed per-section
  summaries with slide references, and place its concepts into a growing concept
  hierarchy shared across courses, e.g. Science › Computer Science › Machine Learning.
- Three databases *are* the wiki: raw documents (Garage S3 + MongoDB), summaries
  (MongoDB) and the concept graph (Neo4j). Exercises without official solutions
  get step-by-step solutions marked as *generated, not official*.
- Python, Docker Compose; seeded with Machine Learning, I2DL and Database Systems.

**Frontend** ([hackatum26/frontend](https://github.com/hackatum26/frontend)): an
interactive map of a field's topics plus a lecture-by-lecture view with exercises
and old exam questions (React, TypeScript).

**What it became: my ML Map** (private repository). An interactive map of machine
learning models and concepts across four TUM courses, from kNN and SVMs to
Transformers and generative models, with tags, a concept matrix, and a
lecture-by-lecture view linking slides, exercise sheets and old exam questions.
It stays private because it builds on course exercises and exams that aren't public.
