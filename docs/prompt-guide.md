# Prompt Guide (New Project / Brownfield Zero-KB / Cross-Workflow Migration / Execution)

**English** | [中文](prompt-guide.zh-CN.md)

With `ospec-workbench` installed (`ospec skill install --all`), simply state your engineering goal in plain language — your AI harness will automatically invoke the 4-layer KB, `L1 → L2 → L3` wave planner, isolated worktree loop, and decoupled evaluator.

---

## 1. Starting a Brand-New Project (0-to-1)

```text
We are starting a new [project name & stack, e.g. Three.js 3D racer / multi-tenant SaaS]. Initialize Ospec's 4-layer living KB and bind to Ospec Workbench, draft a structured Spec Markdown for v1.0, compile it into stages and an L1 -> L2 -> L3 task tree with real fileRefs and manual gates via ospec plan spec, and run ospec plan waves.
```

---

## 2. Onboarding an Existing Project with ZERO Knowledge Base

```text
This is an existing codebase with no knowledge docs. Run ospec connect to bind it to Ospec Workbench, then run ospec kb init to auto-scan the tech stack, test commands, and code modules into a 100%-covered 4-layer KB. Inspect the core entrypoints to enrich .ospec/rules.md and .ospec/modules/*.md with critical legacy invariants and run ospec kb index. Do NOT enter historical completed features — decompose ONLY our upcoming [describe new feature / refactor] into L1->L2->L3 tasks.
```

---

## 3. Migrating Knowledge from Other Workflows (Claude / Cursor / OpenSpec / Spec-Kit / ADR / 2.x)

```text
Run ospec kb migrate to preview existing external workflow rules/specs in this repo, apply the non-destructive migration via ospec kb migrate --apply (preserving all original files), and run ospec kb audit to verify 100% module coverage.
```

---

## 4. Dual-Track Execution, Independent Blind Review & `@-handoff`

- **Quick Change**:
  ```text
  Create an ospec plan change for [bugfix / small enhancement] with --affects, locate only the relevant KB slices, implement and run tests, fulfill any L2 Docs Obligations, submit with ospec work done, and verify via ospec work evaluate.
  ```
- **Claim Next Wave Task**:
  ```text
  Check ospec work radar for file collisions, claim the next highest-priority task via ospec work next, read its TaskPacket and ospec kb locate slices, implement and pass verification tests, update bound L2 docs, and submit via ospec work done.
  ```
- **Cross-Model Blind Evaluation & `@-handoff`**:
  ```text
  Run ospec work evaluate <taskCode> --cross for an independent blind review, and export a cross-client handoff packet via ospec work handoff <taskCode> --out .ospec/handoff.md.
  ```
