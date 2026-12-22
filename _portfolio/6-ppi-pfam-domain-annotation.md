---
title: "PPI — Residue-Level Pfam Domain Annotation"
excerpt: "A ProtENN2-style residual CNN that labels every residue of a protein with its Pfam domain family, comparing one-hot sequence input with ProtT5 embeddings. Team project, TUM (2025)."
collection: portfolio
accent: "#7048e8"
icon: "🏷️"
context: "Team project · TUM · 2025"
link: https://github.com/BetelgeuseBugFixer/PPI
repos:
  - name: "PPI"
    url: "https://github.com/BetelgeuseBugFixer/PPI"
---

A PyTorch re-implementation of the **ProtENN2** architecture (dilated residual
CNN) that annotates **Pfam domains residue by residue** across 628 families. We
compared one-hot sequence encodings with **ProtT5 protein language model
embeddings** on an easier and a harder dataset split, and analysed the results
per family. I contributed especially to the concept and analysis of the project.
