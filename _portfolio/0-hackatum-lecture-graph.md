---
title: "ML Map (hackaTUM 2026) — A Knowledge Map Built from Lectures"
excerpt: "Hackathon project: AI agents read lecture slides, exercises and readings and build one connected map of the subject matter itself, its concepts and how they relate across courses, with every statement traced to its slide. I built the data-processing pipeline; the project grew into my ML Map. Both have a public demo."
collection: portfolio
accent: "#8b5cf6"
icon_img: "/ml-map/img/icon/axolotl-128.png"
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
lecture teaches its concepts in isolation, so build **one living knowledge map
of the subject matter itself**: the concepts, methods and how they relate across
courses. It is written only from the professors' own material, every statement
is linked back to the slide it came from, and the professors review it.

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
interactive map of a field's concepts and methods, plus a view of which lecture
covers what, and a quiz game with a mascot, a card deck and a little market
(React, TypeScript). **[Try the demo ▸](/ml-map-hackatum-2026/)**

**What it became: my mini ML Map** (private repository). My own, smaller version:
an interactive map of machine learning models and concepts, from kNN and SVMs to
Transformers and generative models, with explanations, tags, a concept matrix and
a glossary, built from the content of several TUM courses. **It has no automated
agentic data-processing pipeline:** the content lives in text files that a build
script turns into the map, instead of AI agents processing uploaded lectures. The repository stays
private because it also links the courses' slides, exercises and old exams, which
aren't public. **[Try the public demo ▸](/ml-map/)** (course material removed)
