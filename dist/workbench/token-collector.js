"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanLocalTokenUsage = scanLocalTokenUsage;
exports.estimateUsdCost = estimateUsdCost;
exports.encodeClaudeProjectSlug = encodeClaudeProjectSlug;
exports.TokenSessionTracker = void 0;

const fs = require("fs");
const os = require("os");
const path = require("path");

const MAX_FILES_PER_PROVIDER = 32;
const MAX_FILE_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_READ_CHUNK_BYTES = 4 * 1024 * 1024;

function normalizeDirForMatch(dir) {
    if (!dir) return null;
    const resolved = path.resolve(String(dir)).replace(/[\\/]+$/, "");
    return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function isSameOrChildDir(candidateDir, targetNormDir) {
    if (!targetNormDir) return true;
    if (!candidateDir) return false;
    const normCand = normalizeDirForMatch(candidateDir);
    if (!normCand) return false;
    if (normCand === targetNormDir) return true;
    const sep = path.sep;
    return normCand.startsWith(targetNormDir.endsWith(sep) ? targetNormDir : targetNormDir + sep);
}

/**
 * Claude Code encodes workspace paths into directory names under ~/.claude/projects/
 * by replacing path separators, colons, dots, underscores, and spaces with '-'.
 */
function encodeClaudeProjectSlug(projectDir) {
    const resolved = path.resolve(String(projectDir)).replace(/[\\/]+$/, "");
    return resolved.replace(/[^A-Za-z0-9-]/g, "-");
}

function estimateUsdCost(modelName, inputTokens, outputTokens, cacheTokens = 0) {
    const m = String(modelName || "").toLowerCase();
    let inRate = 3.0;
    let outRate = 15.0;
    let cacheRate = 0.3;

    if (m.includes("opus")) {
        inRate = 15.0; outRate = 75.0; cacheRate = 1.5;
    } else if (m.includes("haiku")) {
        inRate = 0.8; outRate = 4.0; cacheRate = 0.08;
    } else if (m.includes("sonnet") || m.includes("claude")) {
        inRate = 3.0; outRate = 15.0; cacheRate = 0.3;
    } else if (m.includes("gpt-5") || m.includes("codex") || m.includes("o3") || m.includes("o4")) {
        inRate = 2.5; outRate = 10.0; cacheRate = 0.25;
    } else if (m.includes("mini") || m.includes("flash")) {
        inRate = 0.25; outRate = 1.0; cacheRate = 0.03;
    } else if (m.includes("gemini")) {
        inRate = 1.25; outRate = 10.0; cacheRate = 0.125;
    }

    const usd =
        (Math.max(0, inputTokens) / 1_000_000) * inRate +
        (Math.max(0, outputTokens) / 1_000_000) * outRate +
        (Math.max(0, cacheTokens) / 1_000_000) * cacheRate;
    return Number(usd.toFixed(6));
}

function collectRecentFiles(rootDir, exts, maxAgeMs = MAX_FILE_AGE_MS, dirFilter = null) {
    if (!rootDir || !fs.existsSync(rootDir)) return [];
    const results = [];
    const cutoff = Date.now() - maxAgeMs;

    function walk(dir, depth) {
        if (depth > 5) return;
        let entries = [];
        try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
        } catch {
            return;
        }
        for (const e of entries) {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) {
                if (depth === 0 && dirFilter && !dirFilter(e.name, full)) {
                    continue;
                }
                walk(full, depth + 1);
            } else if (e.isFile()) {
                const ext = path.extname(e.name).toLowerCase();
                if (!exts.includes(ext)) continue;
                try {
                    const st = fs.statSync(full);
                    if (st.size > 0 && st.mtimeMs >= cutoff) {
                        results.push({ path: full, mtimeMs: st.mtimeMs, size: st.size });
                    }
                } catch {
                    // skip unreadable
                }
            }
        }
    }

    walk(rootDir, 0);
    results.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return results.slice(0, MAX_FILES_PER_PROVIDER);
}

/**
 * Read bytes from `startOffset` up to the last complete newline (capped at MAX_READ_CHUNK_BYTES).
 * Returns `{ text, nextOffset }` so partial trailing lines are safely deferred until completed.
 */
function readIncrementalLines(filePath, startOffset, currentSize) {
    if (currentSize <= startOffset) {
        return { lines: [], nextOffset: currentSize };
    }
    let effectiveStart = startOffset;
    if (currentSize - effectiveStart > MAX_READ_CHUNK_BYTES) {
        effectiveStart = currentSize - MAX_READ_CHUNK_BYTES;
    }
    const len = currentSize - effectiveStart;
    const buf = Buffer.alloc(len);
    let fd = null;
    let bytesRead = 0;
    try {
        fd = fs.openSync(filePath, "r");
        bytesRead = fs.readSync(fd, buf, 0, len, effectiveStart);
    } catch {
        return { lines: [], nextOffset: startOffset };
    } finally {
        if (fd !== null) {
            try { fs.closeSync(fd); } catch { /* ignore */ }
        }
    }
    if (bytesRead <= 0) {
        return { lines: [], nextOffset: startOffset };
    }
    const slice = buf.subarray(0, bytesRead);
    const lastNewline = slice.lastIndexOf(0x0a); // '\n'
    // If file ends without newline, still parse if no more writes expected right now,
    // or advance up to lastNewline + 1 when newline exists
    if (lastNewline === -1) {
        const rawText = slice.toString("utf8").trim();
        if (rawText.startsWith("{") && rawText.endsWith("}")) {
            return { lines: [rawText], nextOffset: effectiveStart + bytesRead };
        }
        return { lines: [], nextOffset: effectiveStart };
    }
    const completeText = slice.subarray(0, lastNewline + 1).toString("utf8");
    return {
        lines: completeText.split(/\r?\n/).filter(Boolean),
        nextOffset: effectiveStart + lastNewline + 1,
    };
}

function addBucket(map, providerName, modelName, input, output, cache) {
    const inVal = Math.max(0, Math.round(Number(input) || 0));
    const outVal = Math.max(0, Math.round(Number(output) || 0));
    const cacheVal = Math.max(0, Math.round(Number(cache) || 0));
    if (inVal === 0 && outVal === 0 && cacheVal === 0) return;

    const cleanModel = String(modelName || providerName || "unknown").trim();
    const key = `${providerName}::${cleanModel}`;
    const prev = map.get(key) || {
        providerName,
        modelName: cleanModel,
        inputTokens: 0,
        outputTokens: 0,
        cacheTokens: 0,
    };
    prev.inputTokens += inVal;
    prev.outputTokens += outVal;
    prev.cacheTokens += cacheVal;
    map.set(key, prev);
}

function processClaudeLines(lines, state, targetNormDir, buckets) {
    for (const line of lines) {
        let obj;
        try {
            obj = JSON.parse(line);
        } catch {
            continue;
        }
        if (obj.cwd && typeof obj.cwd === "string") {
            state.sessionCwd = obj.cwd;
        }
        if (targetNormDir && state.sessionCwd && !isSameOrChildDir(state.sessionCwd, targetNormDir)) {
            continue;
        }
        const msg = obj.message || obj;
        const usage = msg.usage || obj.usage;
        if (!usage || typeof usage !== "object") continue;

        const dedupId = obj.requestId || msg.id || null;
        if (dedupId) {
            const sig = `${dedupId}:${usage.output_tokens || 0}`;
            if (state.seenIds.has(sig)) continue;
            state.seenIds.add(sig);
            if (state.seenIds.size > 2000) {
                const first = state.seenIds.values().next().value;
                state.seenIds.delete(first);
            }
        }

        const model = msg.model || obj.model || "claude-sonnet";
        const input = Number(usage.input_tokens || 0);
        const output = Number(usage.output_tokens || 0);
        const cache =
            Number(usage.cache_read_input_tokens || 0) +
            Number(usage.cache_creation_input_tokens || 0);
        addBucket(buckets, "Anthropic (Claude Code)", model, input, output, cache);
    }
}

function processCodexLines(lines, state, targetNormDir, buckets) {
    for (const line of lines) {
        let obj;
        try {
            obj = JSON.parse(line);
        } catch {
            continue;
        }
        const cwdCandidate = obj.cwd || obj.payload?.cwd || obj.meta?.cwd;
        if (typeof cwdCandidate === "string" && cwdCandidate.trim()) {
            state.sessionCwd = cwdCandidate.trim();
        }
        const modelCandidate =
            obj.model ||
            obj.payload?.model ||
            obj.payload?.info?.model ||
            obj.meta?.model;
        if (typeof modelCandidate === "string" && modelCandidate.trim()) {
            state.sessionModel = modelCandidate.trim();
        }

        if (targetNormDir && state.sessionCwd && !isSameOrChildDir(state.sessionCwd, targetNormDir)) {
            state.excludedByCwd = true;
            continue;
        }
        if (state.excludedByCwd) continue;

        const totalUsage = obj.payload?.info?.total_token_usage || obj.total_token_usage;
        if (totalUsage && typeof totalUsage === "object") {
            const input = Number(totalUsage.input_tokens || 0);
            const output = Number(totalUsage.output_tokens || 0);
            const cache = Number(totalUsage.cached_input_tokens || totalUsage.cache_read_input_tokens || 0);
            const prev = state.prevCodexTotals || { input: 0, output: 0, cache: 0 };
            const dIn = Math.max(0, input - prev.input);
            const dOut = Math.max(0, output - prev.output);
            const dCache = Math.max(0, cache - prev.cache);
            if (dIn > 0 || dOut > 0 || dCache > 0) {
                state.prevCodexTotals = {
                    input: Math.max(prev.input, input),
                    output: Math.max(prev.output, output),
                    cache: Math.max(prev.cache, cache),
                };
                addBucket(buckets, "OpenAI (Codex)", state.sessionModel, dIn, dOut, dCache);
            }
            continue;
        }

        const directUsage = obj.usage || obj.payload?.usage;
        if (directUsage && typeof directUsage === "object") {
            addBucket(
                buckets,
                "OpenAI (Codex)",
                state.sessionModel,
                directUsage.input_tokens || directUsage.prompt_tokens || 0,
                directUsage.output_tokens || directUsage.completion_tokens || 0,
                directUsage.cached_input_tokens || directUsage.cache_read_input_tokens || 0,
            );
        }
    }
}

function processGeminiLines(lines, state, targetNormDir, buckets) {
    for (const line of lines) {
        if (!line.includes("token") && !line.includes("Token")) continue;
        let obj;
        try {
            obj = JSON.parse(line);
        } catch {
            continue;
        }
        const cwdCandidate = obj.cwd || obj.projectDir;
        if (typeof cwdCandidate === "string" && cwdCandidate.trim()) {
            state.sessionCwd = cwdCandidate.trim();
        }
        if (targetNormDir && state.sessionCwd && !isSameOrChildDir(state.sessionCwd, targetNormDir)) {
            continue;
        }
        const meta = obj.usageMetadata || obj.usage || obj.tokenUsage;
        if (!meta || typeof meta !== "object") continue;
        const model = obj.model || obj.modelName || "gemini";
        const input = Number(meta.promptTokenCount || meta.inputTokens || meta.input_tokens || 0);
        const output = Number(meta.candidatesTokenCount || meta.outputTokens || meta.output_tokens || 0);
        const cache = Number(meta.cachedContentTokenCount || meta.cacheTokens || 0);
        addBucket(buckets, "Google (Gemini / Antigravity)", model, input, output, cache);
    }
}

function formatBuckets(buckets) {
    const items = Array.from(buckets.values()).map((item) => ({
        ...item,
        totalTokens: item.inputTokens + item.outputTokens + item.cacheTokens,
        tokenCostUsd: estimateUsdCost(
            item.modelName,
            item.inputTokens,
            item.outputTokens,
            item.cacheTokens,
        ),
    }));
    items.sort((a, b) => b.totalTokens - a.totalTokens);
    return items;
}

function createEmptyFileState() {
    return {
        offset: 0,
        seenIds: new Set(),
        sessionModel: "codex",
        sessionCwd: null,
        excludedByCwd: false,
        prevCodexTotals: null,
    };
}

/**
 * One-shot scan of recent local token usage (optionally scoped to `options.projectDir`).
 */
function scanLocalTokenUsage(options = {}) {
    const tracker = new TokenSessionTracker({ ...options, skipBaseline: true });
    return tracker.collectDeltas();
}

/**
 * Project-scoped, Byte-Offset Incremental Token Usage Tracker.
 * Reads each JSONL file only from its last read byte offset (`O(new bytes)`),
 * isolates attribution to `options.projectDir` when provided, and never suffers
 * negative drift when older files age out of the scan window.
 */
class TokenSessionTracker {
    constructor(options = {}) {
        this.options = options;
        this.fileStates = new Map();
        this.targetNormDir = options.projectDir ? normalizeDirForMatch(options.projectDir) : null;
        this.claudeSlug = options.projectDir
            ? encodeClaudeProjectSlug(options.projectDir).toLowerCase()
            : null;
        if (!options.skipBaseline) {
            // Fast baseline pass: advance file byte offsets & cumulative counters to current EOF
            this._scanPass(new Map());
        }
    }

    _getOrInitState(filePath, currentSize) {
        let st = this.fileStates.get(filePath);
        if (!st || currentSize < st.offset) {
            // New file or file was truncated/rotated
            st = createEmptyFileState();
            this.fileStates.set(filePath, st);
        }
        return st;
    }

    _scanPass(buckets) {
        const home = os.homedir();
        const claudeDir =
            this.options.claudeDir !== undefined
                ? this.options.claudeDir
                : path.join(home, ".claude", "projects");
        const codexDir =
            this.options.codexDir !== undefined
                ? this.options.codexDir
                : path.join(home, ".codex", "sessions");
        const geminiDir =
            this.options.geminiDir !== undefined
                ? this.options.geminiDir
                : path.join(home, ".gemini", "tmp");
        const maxAgeMs = this.options.maxAgeMs || MAX_FILE_AGE_MS;

        if (claudeDir) {
            // Filter top-level ~/.claude/projects/<encoded-dir> subdirectories when slug matches,
            // while still allowing flat JSONL files directly inside `claudeDir` (e.g. unit tests).
            const claudeDirFilter = this.claudeSlug
                ? (dirName) => dirName.toLowerCase().includes(this.claudeSlug)
                : null;
            for (const f of collectRecentFiles(claudeDir, [".jsonl"], maxAgeMs, claudeDirFilter)) {
                const state = this._getOrInitState(f.path, f.size);
                if (f.size === state.offset) continue;
                const { lines, nextOffset } = readIncrementalLines(f.path, state.offset, f.size);
                state.offset = nextOffset;
                if (lines.length > 0) {
                    processClaudeLines(lines, state, this.targetNormDir, buckets);
                }
            }
        }

        if (codexDir) {
            for (const f of collectRecentFiles(codexDir, [".jsonl"], maxAgeMs)) {
                const state = this._getOrInitState(f.path, f.size);
                if (f.size === state.offset || state.excludedByCwd) {
                    state.offset = f.size;
                    continue;
                }
                const { lines, nextOffset } = readIncrementalLines(f.path, state.offset, f.size);
                state.offset = nextOffset;
                if (lines.length > 0) {
                    processCodexLines(lines, state, this.targetNormDir, buckets);
                }
            }
        }

        if (geminiDir) {
            for (const f of collectRecentFiles(geminiDir, [".jsonl", ".json"], maxAgeMs)) {
                const state = this._getOrInitState(f.path, f.size);
                if (f.size === state.offset) continue;
                const { lines, nextOffset } = readIncrementalLines(f.path, state.offset, f.size);
                state.offset = nextOffset;
                if (lines.length > 0) {
                    processGeminiLines(lines, state, this.targetNormDir, buckets);
                }
            }
        }
    }

    collectDeltas() {
        const buckets = new Map();
        this._scanPass(buckets);
        return formatBuckets(buckets);
    }
}

exports.TokenSessionTracker = TokenSessionTracker;
