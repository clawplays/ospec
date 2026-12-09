# Prompt Guide

Keep prompts short and outcome-focused. With `ospec-workbench` and `ospec` skills installed, your AI coding agent automatically expands WBS hierarchy rules, DAG wave dependencies, repository hygiene, and verification contracts.

---

## 1. Ospec Workbench & Multi-Agent Prompts

### Decompose a Requirement into `L1 → L2 → L3` Tasks & Parallel Waves

```text
Connect to Ospec Workbench and decompose this requirement into stages and an L1 -> L2 -> L3 task tree with real DAG dependencies, file references, and manual gates, then show the execution waves.
```

The agent will automatically check `ospec workbench status`, compile a structured Spec via `ospec plan spec`, and verify parallel waves and critical path via `ospec plan waves`.

### Claim & Complete the Next Ready Task

```text
Claim the next highest-priority ready task from Ospec, inspect its TaskPacket and relevant docs, implement and run tests, and submit verification evidence.
```

The agent runs `ospec work next` → `ospec work packet` → `ospec kb locate` → implements & tests → `ospec work submit`.

### Propose Reusable Engineering Knowledge

```text
Submit the root cause and architectural fix we just verified as an Ospec knowledge proposal for team review.
```

---

## 2. Repository-Native Spec Prompts (`init / change / goal`)

### Initialize Project Knowledge

```text
Use /ospec to initialize this project.
```

### Advance a Routine Change or Bug Fix

```text
Use /ospec-change to create and advance a change for this requirement.
```

### Advance a Full Multi-Module Goal

```text
Use /ospec-goal to carry this requirement through planning review, implementation, testing, and final verification.
```

### Archive After Acceptance

```text
Use /ospec to archive this accepted change.
```
