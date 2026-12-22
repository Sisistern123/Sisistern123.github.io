---
title: "Mutation Design with Protein Language Models"
excerpt: "Scoring every possible mutation of a protein with three models (VESPA, ESM-3, ProteinMPNN), then combining them into a consensus ranking and an order list of 40 single and double mutants for the lab."
collection: portfolio
accent: "#0ca678"
icon: "🧪"
context: "Project · 2025"
repos:
  - name: "test_logodds"
    note: "private repository"
    private: true
---

Which mutations make a protein better? I scored **every single amino-acid
substitution** of a protein with three different models, the variant-effect
predictor **VESPA**, the protein language model **ESM-3** and the structure-based
**ProteinMPNN**, and merged their log-odds into a consensus ranking. The best
single mutants were combined and rescored as **double mutants**, and the final
selection (top picks per model plus consensus candidates) was turned into an
**order list of 40 variants**, back-translated into DNA ready for synthesis.
