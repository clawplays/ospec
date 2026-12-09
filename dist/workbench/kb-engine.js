"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.L0_ALWAYS_MAX_LINES = 150;
exports.scanLocalFourLayerKb = scanLocalFourLayerKb;
exports.locateLocalKbSlices = locateLocalKbSlices;
exports.auditLocalKbCoverage = auditLocalKbCoverage;
exports.rebuildLocalLivingIndex = rebuildLocalLivingIndex;
const fs = require("fs");
const path = require("path");
const L0_ALWAYS_MAX_LINES = 150;
const SKIP_DIRS = new Set([
    ".git", "node_modules", "dist", "build", "out", "coverage",
    "playwright-report", "test-results", ".vite", ".next", ".nuxt",
    ".turbo", ".cache", "__pycache__", ".venv", "venv", "target", "bin", "obj",
]);
const OSPEC_SKIP_DIRS = new Set(["cache", "tools", "templates"]);
const OSPEC_SKIP_FILES = new Set([
    "skill.md", "skill.index.json", "index.json", "asset-sources.json", "config.json", "project.json",
]);
const SENSITIVE_RE = [/^\.env($|\.)/i, /\.pem$/i, /\.key$/i, /\.p12$/i, /\.pfx$/i, /^id_rsa/i, /^id_ed25519/i, /^credentials\.json$/i, /^\.npmrc$/i];
const NON_CODE_PREFIXES = ["docs/", ".ospec/", "changes/", "for-ai/", "node_modules/", "dist/"];
const RECOMMENDED_TEMPLATES = [
    { path: ".ospec/rules.md", title: "项目执行红线 (L0 必读)", category: "rules", layer: "L0_always", description: "AI 每次开工必读：本项目专属红线与验证命令（限 ≤150 行）" },
    { path: ".ospec/architecture.md", title: "项目框架与模块地图 (L0 必读)", category: "architecture", layer: "L0_always", description: "AI 每次开工必读：核心技术栈、目录结构与模块指针（限 ≤150 行）" },
    { path: ".ospec/for-ai/routing.md", title: "AI 流程与语言路由 (L0 必读)", category: "rules", layer: "L0_always", description: "融合 2.0 ai-guide：定义 Change/Goal 双轨选择与按需检索铁律" },
    { path: ".ospec/api.md", title: "API 与数据契约 (L2 按需)", category: "api", layer: "L2_domain", description: "接口协议与数据表契约（按 affects 路径触发）" },
    { path: ".ospec/decisions.md", title: "关键架构决策 ADR (L2 按需)", category: "decisions", layer: "L2_domain", description: "架构选型、门禁拍板与历史踩坑结论" },
];
function isSensitive(name) {
    return SENSITIVE_RE.some((re) => re.test(name));
}
function isInsideRoot(root, candidate) {
    const rel = path.relative(root, candidate);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}
function normPath(raw) {
    return String(raw || "").trim().replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "").replace(/\/+$/, "");
}
function codePrefixMatches(prefixRaw, targetRaw) {
    const pref = normPath(prefixRaw).replace(/\/\*+$/, "");
    const target = normPath(targetRaw);
    if (!pref || !target)
        return false;
    return target === pref || target.startsWith(`${pref}/`);
}
function estimateTokens(text) {
    return text ? Math.max(1, Math.ceil(text.length / 3.2)) : 0;
}
function slugifyHeading(h, idx) {
    const c = String(h || "").toLowerCase().replace(/[`*_~()[\]{}.,:;!?/\\]+/g, " ").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
    return c.length > 0 ? c.slice(0, 80) : `section-${idx}`;
}
function extractSummary(text, limit = 120) {
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    const prose = [];
    let fenced = false;
    for (const line of lines) {
        const t = line.trim();
        if (/^(```|~~~)/.test(t)) {
            fenced = !fenced;
            continue;
        }
        if (fenced)
            continue;
        if (!t) {
            if (prose.length > 0)
                break;
            continue;
        }
        if (t.startsWith("#") || t.startsWith("<!--") || t.startsWith("|"))
            continue;
        const clean = t.replace(/^([-*+]|\d+\.)\s+/, "").replace(/^>\s*/, "").trim();
        if (clean) {
            prose.push(clean);
            if (prose.join(" ").length >= limit)
                break;
        }
    }
    const p = prose.join(" ").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\s+/g, " ").trim();
    if (!p)
        return "";
    return p.length <= limit ? p : `${p.slice(0, limit).trimEnd()}...`;
}
function parseFrontmatter(rawText) {
    const norm = String(rawText || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const m = /^---\n([\s\S]*?)\n---\n?/.exec(norm);
    if (!m)
        return { affects: [], tags: [], features: [], body: norm, bodyStartLine: 1 };
    const yaml = m[1];
    const body = norm.slice(m[0].length);
    const bodyStartLine = m[0].split("\n").length;
    let title;
    let domain;
    let status;
    const affects = [];
    const tags = [];
    const features = [];
    let listKey = null;
    for (const rawLine of yaml.split("\n")) {
        const t = rawLine.trim();
        if (!t || t.startsWith("#"))
            continue;
        const li = /^-\s+(.+)$/.exec(t);
        if (li && listKey) {
            const v = li[1].trim().replace(/^['"]|['"]$/g, "");
            if (v) {
                if (listKey === "affects")
                    affects.push(normPath(v));
                else if (listKey === "tags")
                    tags.push(v);
                else if (listKey === "features")
                    features.push(v);
            }
            continue;
        }
        const kv = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(t);
        if (!kv) {
            listKey = null;
            continue;
        }
        const key = kv[1].toLowerCase();
        const val = kv[2].trim();
        listKey = null;
        const parseArr = (s) => (s.startsWith("[") && s.endsWith("]") ? s.slice(1, -1) : s).split(",").map((x) => x.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean);
        if (key === "title" && val)
            title = val.replace(/^['"]|['"]$/g, "");
        else if (key === "domain" && val)
            domain = val.replace(/^['"]|['"]$/g, "");
        else if (key === "status" && val) {
            const sv = val.replace(/^['"]|['"]$/g, "").toLowerCase();
            if (sv === "active" || sv === "draft" || sv === "deprecated")
                status = sv;
        }
        else if (key === "affects" || key === "code" || key === "paths") {
            if (!val)
                listKey = "affects";
            else
                parseArr(val).forEach((x) => affects.push(normPath(x)));
        }
        else if (key === "tags") {
            if (!val)
                listKey = "tags";
            else
                tags.push(...parseArr(val));
        }
        else if (key === "features") {
            if (!val)
                listKey = "features";
            else
                features.push(...parseArr(val));
        }
    }
    return {
        title,
        domain,
        status,
        affects: Array.from(new Set(affects.filter(Boolean))),
        tags: Array.from(new Set(tags.filter(Boolean))),
        features: Array.from(new Set(features.filter(Boolean))),
        body,
        bodyStartLine,
    };
}
function classifyPath(relRaw) {
    const rel = normPath(relRaw);
    const l = rel.toLowerCase();
    if (l === ".ospec/rules.md" || l === ".ospec/for-ai/routing.md" || l === "for-ai/ai-guide.md" || l === ".ospec/for-ai/ai-guide.md" || l === "agents.md" || l === "claude.md" || l === "gemini.md") {
        return { layer: "L0_always", readPolicy: "always", category: "rules" };
    }
    if (l === ".ospec/architecture.md") {
        return { layer: "L0_always", readPolicy: "always", category: "architecture" };
    }
    if (l === "docs/project/feature-catalog.md" || l === ".ospec/feature-catalog.md" || l === "readme.md") {
        return { layer: "L1_index", readPolicy: "index_first", category: "catalog" };
    }
    if (l.startsWith("changes/archive/") || l.startsWith(".ospec/changes/archive/") || l.startsWith(".ospec/records/") || l.startsWith("docs/records/") || l === "changelog.md") {
        return { layer: "L3_archive", readPolicy: "archive_only", category: "records" };
    }
    if (l.startsWith("for-ai/") || l.startsWith(".ospec/for-ai/"))
        return { layer: "L2_domain", readPolicy: "on_demand", category: "rules" };
    if (l === ".ospec/api.md" || l.startsWith(".ospec/api/") || l.startsWith("docs/api/") || l.includes("api-overview"))
        return { layer: "L2_domain", readPolicy: "on_demand", category: "api" };
    if (l === ".ospec/decisions.md" || l.startsWith(".ospec/decisions/") || l.startsWith("docs/decisions/") || l.includes("/adr"))
        return { layer: "L2_domain", readPolicy: "on_demand", category: "decisions" };
    if (l.startsWith(".ospec/modules/") || l.startsWith("docs/design/") || l.startsWith("docs/architecture/") || l.startsWith("docs/project/") || l.includes("architecture") || l.includes("tech-stack")) {
        return { layer: "L2_domain", readPolicy: "on_demand", category: "architecture" };
    }
    if (l.startsWith(".ospec/specs/") || l.startsWith(".ospec/changes/") || l.startsWith("docs/")) {
        return { layer: "L2_domain", readPolicy: "on_demand", category: "specs" };
    }
    return { layer: "L2_domain", readPolicy: "on_demand", category: "custom" };
}
function looksLikeCodePath(cand) {
    const n = normPath(cand);
    if (!n || n.includes(" ") || n.startsWith("http"))
        return false;
    if (NON_CODE_PREFIXES.some((p) => n.startsWith(p)))
        return false;
    return n.includes("/") || /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|cs|cpp|c|h|vue|svelte|sql|json|csv|xlsx)$/i.test(n);
}
function parseSections(relPath, rawText) {
    const norm = String(rawText || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const allLines = norm.split("\n");
    const fm = parseFrontmatter(norm);
    const headings = [];
    let inFence = false;
    let marker = "";
    for (let i = fm.bodyStartLine - 1; i < allLines.length; i += 1) {
        const tr = allLines[i].trimStart();
        const fc = /^(`{3,}|~{3,})/.exec(tr);
        if (fc) {
            const m = fc[1][0];
            if (!inFence) {
                inFence = true;
                marker = m;
            }
            else if (m === marker) {
                inFence = false;
                marker = "";
            }
            continue;
        }
        if (!inFence) {
            const hm = /^(#{1,3})\s+(.+?)\s*$/.exec(allLines[i]);
            if (hm)
                headings.push({ lineOneBased: i + 1, heading: hm[2].trim() });
        }
    }
    const resolvedTitle = fm.title || headings[0]?.heading || path.basename(relPath).replace(/\.md$/i, "");
    const docAffects = new Set(fm.affects);
    const docFeatures = new Set(fm.features);
    const parseChunk = (chunk) => {
        const secAff = new Set(fm.affects);
        const secFeat = new Set();
        let secStatus = fm.status || "active";
        let m;
        const declRe = /<!--\s*ospec:(?:feature|doc)s?\s+([^>]+?)\s*-->/gi;
        while ((m = declRe.exec(chunk)) !== null) {
            for (const tok of m[1].trim().split(/\s+/)) {
                if (tok.toLowerCase().startsWith("code:")) {
                    tok.slice(5).split(",").map(normPath).filter(Boolean).forEach((p) => { secAff.add(p); docAffects.add(p); });
                }
                else if (!tok.includes(":")) {
                    const s = tok.replace(/,/g, "").trim();
                    if (s) {
                        secFeat.add(s);
                        docFeatures.add(s);
                    }
                }
            }
        }
        const affRe = /<!--\s*ospec:(?:affects|paths?)\s+([^>]+?)\s*-->/gi;
        while ((m = affRe.exec(chunk)) !== null) {
            m[1].split(/[,\s]+/).map(normPath).filter(Boolean).forEach((p) => { secAff.add(p); docAffects.add(p); });
        }
        const stM = /<!--\s*ospec:status\s+(active|draft|deprecated|removed)\s*-->/i.exec(chunk);
        if (stM)
            secStatus = stM[1].toLowerCase() === "removed" ? "deprecated" : stM[1].toLowerCase();
        const codeRe = /`([^`\r\n]+)`/g;
        while ((m = codeRe.exec(chunk)) !== null) {
            if (looksLikeCodePath(m[1].trim())) {
                const p = normPath(m[1].trim());
                secAff.add(p);
                docAffects.add(p);
            }
        }
        return { affects: Array.from(secAff), featureSlugs: Array.from(secFeat), status: secStatus };
    };
    const sections = [];
    const used = new Map();
    if (headings.length === 0) {
        const d = parseChunk(fm.body.trim());
        sections.push({
            heading: resolvedTitle,
            slug: slugifyHeading(resolvedTitle, 1),
            lineStart: fm.bodyStartLine,
            lineEnd: Math.max(fm.bodyStartLine, allLines.length),
            affects: d.affects,
            featureSlugs: d.featureSlugs,
            status: d.status,
            summary: extractSummary(fm.body),
        });
    }
    else {
        for (let idx = 0; idx < headings.length; idx += 1) {
            const ls = headings[idx].lineOneBased;
            let le = idx + 1 < headings.length ? headings[idx + 1].lineOneBased - 1 : allLines.length;
            while (le > ls && allLines[le - 1].trim() === "")
                le -= 1;
            const chunk = allLines.slice(ls - 1, le).join("\n");
            const d = parseChunk(chunk);
            const base = slugifyHeading(headings[idx].heading, idx + 1);
            const c = used.get(base) || 0;
            used.set(base, c + 1);
            const slug = c === 0 ? base : `${base}-${c + 1}`;
            sections.push({
                heading: headings[idx].heading,
                slug,
                lineStart: ls,
                lineEnd: le,
                affects: d.affects,
                featureSlugs: d.featureSlugs.length > 0 ? d.featureSlugs : [slug],
                status: d.status,
                summary: extractSummary(chunk),
            });
        }
    }
    return {
        title: resolvedTitle,
        domain: fm.domain || null,
        docStatus: fm.status || "active",
        affects: Array.from(docAffects),
        featureSlugs: Array.from(docFeatures),
        tags: fm.tags,
        lineCount: allLines.length,
        estimatedTokens: estimateTokens(norm),
        summary: sections.find((s) => s.summary)?.summary || extractSummary(fm.body) || resolvedTitle,
        sections,
    };
}
function scanLocalFourLayerKb(projectId, canonicalRoot) {
    const ospecDir = path.join(canonicalRoot, ".ospec");
    const hasOspecDir = fs.existsSync(ospecDir) && fs.statSync(ospecDir).isDirectory();
    const hasLivingIndex = fs.existsSync(path.join(ospecDir, "index.json"));
    const hasFeatureCatalog = fs.existsSync(path.join(canonicalRoot, "docs", "project", "feature-catalog.md")) ||
        fs.existsSync(path.join(ospecDir, "feature-catalog.md"));
    const entries = [];
    const seen = new Set();
    const ingest = (absFile, relRaw, source) => {
        const rel = normPath(relRaw);
        if (seen.has(rel))
            return;
        let st;
        try {
            const real = fs.realpathSync(absFile);
            if (!isInsideRoot(canonicalRoot, real))
                return;
            st = fs.statSync(real);
            if (!st.isFile() || st.size > 1024 * 1024)
                return;
        }
        catch {
            return;
        }
        if (path.basename(rel).toLowerCase() === "readme.md" && rel.includes("/") && st.size < 180)
            return;
        let raw = "";
        try {
            raw = fs.readFileSync(absFile, "utf8");
        }
        catch {
            return;
        }
        seen.add(rel);
        const cls = classifyPath(rel);
        const parsed = parseSections(rel, raw);
        const overBudget = cls.layer === "L0_always" && parsed.lineCount > L0_ALWAYS_MAX_LINES;
        entries.push({
            path: rel,
            name: path.basename(rel),
            title: parsed.title,
            category: cls.category,
            layer: cls.layer,
            readPolicy: cls.readPolicy,
            docStatus: parsed.docStatus,
            domain: parsed.domain,
            affects: parsed.affects,
            featureSlugs: parsed.featureSlugs,
            tags: parsed.tags,
            lineCount: parsed.lineCount,
            sectionCount: parsed.sections.length,
            estimatedTokens: parsed.estimatedTokens,
            overBudget,
            summary: parsed.summary,
            sections: parsed.sections,
            sizeBytes: st.size,
            updatedAt: st.mtime.toISOString(),
            source,
        });
    };
    const walk = (dirAbs, relPref, source, depth, maxDepth, isOspec) => {
        if (depth > maxDepth || !fs.existsSync(dirAbs))
            return;
        let items;
        try {
            items = fs.readdirSync(dirAbs, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const it of items) {
            if (isSensitive(it.name))
                continue;
            const full = path.join(dirAbs, it.name);
            const rel = `${relPref}/${it.name}`;
            if (it.isDirectory()) {
                if (SKIP_DIRS.has(it.name))
                    continue;
                if (isOspec && OSPEC_SKIP_DIRS.has(it.name.toLowerCase()))
                    continue;
                walk(full, rel, source, depth + 1, maxDepth, isOspec);
            }
            else if (it.isFile() && /\.md$/i.test(it.name)) {
                if (isOspec && OSPEC_SKIP_FILES.has(it.name.toLowerCase()))
                    continue;
                ingest(full, rel, rel.toLowerCase().includes("/archive/") ? "archive_dir" : source);
            }
        }
    };
    if (hasOspecDir)
        walk(ospecDir, ".ospec", "ospec_dir", 0, 4, true);
    walk(path.join(canonicalRoot, "for-ai"), "for-ai", "for_ai_dir", 0, 3, false);
    walk(path.join(canonicalRoot, "docs"), "docs", "docs_dir", 0, 5, false);
    walk(path.join(canonicalRoot, "changes", "archive"), "changes/archive", "archive_dir", 0, 4, false);
    for (const rf of ["AGENTS.md", "CLAUDE.md", "GEMINI.md", "README.md", "CHANGELOG.md"]) {
        const abs = path.join(canonicalRoot, rf);
        if (fs.existsSync(abs))
            ingest(abs, rf, rf === "CHANGELOG.md" ? "archive_dir" : "root_rule");
    }
    const lRank = { L0_always: 0, L1_index: 1, L2_domain: 2, L3_archive: 3 };
    const cRank = { rules: 0, architecture: 1, catalog: 2, specs: 3, api: 4, decisions: 5, custom: 6, records: 7 };
    entries.sort((a, b) => (lRank[a.layer] - lRank[b.layer]) || (cRank[a.category] - cRank[b.category]) || a.path.localeCompare(b.path));
    return {
        projectId,
        localPath: canonicalRoot,
        bound: true,
        exists: true,
        hasOspecDir,
        summary: {
            l0AlwaysCount: entries.filter((e) => e.layer === "L0_always").length,
            l1IndexCount: entries.filter((e) => e.layer === "L1_index").length,
            l2DomainCount: entries.filter((e) => e.layer === "L2_domain").length,
            l3ArchiveCount: entries.filter((e) => e.layer === "L3_archive").length,
            totalDocs: entries.length,
            totalSections: entries.reduce((s, e) => s + (e.sectionCount || 1), 0),
            totalEstimatedTokens: entries.reduce((s, e) => s + (e.estimatedTokens || 0), 0),
            alwaysReadTokens: entries.filter((e) => e.layer === "L0_always").reduce((s, e) => s + (e.estimatedTokens || 0), 0),
            hasLivingIndex,
            hasFeatureCatalog,
            overBudgetPaths: entries.filter((e) => e.overBudget).map((e) => e.path),
        },
        entries,
        recommendedTemplates: RECOMMENDED_TEMPLATES.map((t) => ({ ...t, exists: seen.has(t.path) })),
    };
}
function computeObligations(entries, targetFiles) {
    const clean = targetFiles.map(normPath).filter(Boolean);
    const out = [];
    const seen = new Set();
    for (const f of clean) {
        if (NON_CODE_PREFIXES.some((p) => f.startsWith(p)))
            continue;
        for (const e of entries) {
            if ((e.layer || "L2_domain") !== "L2_domain" || e.docStatus === "deprecated")
                continue;
            if (e.category === "specs" || e.category === "decisions" || String(e.path || "").startsWith(".ospec/changes/"))
                continue;
            for (const s of e.sections || []) {
                if (s.status === "deprecated")
                    continue;
                let best = "";
                for (const pref of s.affects || []) {
                    if (codePrefixMatches(pref, f)) {
                        const np = normPath(pref).replace(/\/\*+$/, "");
                        if (np.length > best.length)
                            best = np;
                    }
                }
                if (!best)
                    continue;
                const k = `${e.path}#${s.lineStart}`;
                if (seen.has(k))
                    continue;
                seen.add(k);
                out.push({
                    docPath: e.path,
                    docTitle: e.title,
                    heading: s.heading,
                    lineStart: s.lineStart,
                    lineEnd: s.lineEnd,
                    matchedFile: f,
                    matchedPrefix: best,
                    obligation: "update_or_verify_unchanged",
                    hint: `改动 ${f} 触及已绑定文档 ${e.path}#L${s.lineStart}-${s.lineEnd}（${s.heading}）`,
                });
            }
        }
    }
    return out.slice(0, 8);
}
function locateLocalKbSlices(projectId, canonicalRoot, req = {}) {
    const kb = scanLocalFourLayerKb(projectId, canonicalRoot);
    const entries = kb.entries;
    const targetFiles = [
        ...(req.file ? [normPath(req.file)] : []),
        ...(Array.isArray(req.files) ? req.files.map(normPath) : []),
    ].filter(Boolean);
    const wantedFeature = String(req.feature || "").trim().toLowerCase();
    const terms = String(req.q || "").toLowerCase().split(/[\s,，、/:：]+/).map((t) => t.trim()).filter((t) => t.length >= 2);
    const includeArchives = Boolean(req.includeArchives);
    const limit = Math.max(1, Math.min(Number(req.limit || 5), 15));
    const alwaysReadDocs = entries.filter((e) => e.layer === "L0_always").map((e) => ({
        path: e.path,
        title: e.title,
        lineCount: e.lineCount || 0,
        estimatedTokens: e.estimatedTokens || 0,
        overBudget: Boolean(e.overBudget),
    }));
    const totalRepoTokens = entries.reduce((s, e) => s + (e.estimatedTokens || 0), 0);
    const alwaysReadTokens = alwaysReadDocs.reduce((s, d) => s + d.estimatedTokens, 0);
    const candidates = [];
    for (const entry of entries) {
        if (entry.layer === "L0_always" || entry.layer === "L1_index")
            continue;
        if (entry.layer === "L3_archive" && !includeArchives)
            continue;
        const abs = path.join(canonicalRoot, ...entry.path.split("/"));
        let lines = [];
        try {
            lines = fs.readFileSync(abs, "utf8").replace(/\r\n?/g, "\n").split("\n");
        }
        catch {
            lines = [];
        }
        for (const sec of entry.sections || []) {
            if (sec.status === "deprecated" && !includeArchives)
                continue;
            let bestPrefix = "";
            for (const tf of targetFiles) {
                for (const pref of sec.affects || []) {
                    if (codePrefixMatches(pref, tf)) {
                        const np = normPath(pref).replace(/\/\*+$/, "");
                        if (np.length > bestPrefix.length)
                            bestPrefix = np;
                    }
                }
            }
            let matchedBy = null;
            let matchedRule = "";
            let score = 0;
            if (bestPrefix) {
                matchedBy = "code_prefix";
                matchedRule = `code:${bestPrefix}`;
                score += 100 + bestPrefix.length * 2;
            }
            if (wantedFeature) {
                const exact = (sec.featureSlugs || []).some((s) => s.toLowerCase() === wantedFeature) || sec.slug.toLowerCase() === wantedFeature;
                const partial = sec.slug.toLowerCase().includes(wantedFeature) || sec.heading.toLowerCase().includes(wantedFeature);
                if (exact) {
                    if (!matchedBy) {
                        matchedBy = "feature_slug";
                        matchedRule = `feature:${wantedFeature}`;
                    }
                    score += 95;
                }
                else if (partial) {
                    if (!matchedBy) {
                        matchedBy = "feature_slug";
                        matchedRule = `feature~${wantedFeature}`;
                    }
                    score += 55;
                }
            }
            const sliceText = lines.length > 0 ? lines.slice(Math.max(0, sec.lineStart - 1), sec.lineEnd).join("\n").trim() : sec.summary;
            if (terms.length > 0) {
                const hayH = `${entry.title} ${sec.heading} ${sec.slug}`.toLowerCase();
                const hayB = `${sliceText} ${(sec.affects || []).join(" ")}`.toLowerCase();
                let hits = 0;
                for (const tm of terms) {
                    if (hayH.includes(tm)) {
                        score += 35;
                        hits += 1;
                    }
                    else if (hayB.includes(tm)) {
                        score += 15;
                        hits += 1;
                    }
                }
                if (hits > 0 && !matchedBy) {
                    matchedBy = "keyword";
                    matchedRule = `q:${terms.join("+")}`;
                }
            }
            if (targetFiles.length === 0 && !wantedFeature && terms.length === 0) {
                matchedBy = "fallback";
                matchedRule = "top-domain";
                score = 10;
            }
            if (!matchedBy || score <= 0)
                continue;
            candidates.push({
                path: entry.path,
                docTitle: entry.title,
                category: entry.category,
                layer: entry.layer,
                heading: sec.heading,
                slug: sec.slug,
                lineStart: sec.lineStart,
                lineEnd: sec.lineEnd,
                uri: `${entry.path}#L${sec.lineStart}-L${sec.lineEnd}`,
                matchedBy,
                matchedRule,
                score,
                estimatedTokens: estimateTokens(sliceText),
                summary: sec.summary || entry.summary || sec.heading,
                contentMd: sliceText,
            });
        }
    }
    candidates.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
    const matchedSlices = candidates.slice(0, limit);
    const onDemandSliceTokens = matchedSlices.reduce((s, x) => s + x.estimatedTokens, 0);
    const injectedTokens = alwaysReadTokens + onDemandSliceTokens;
    const savedPercent = totalRepoTokens > 0
        ? Number(Math.max(0, Math.min(99.9, ((totalRepoTokens - injectedTokens) / totalRepoTokens) * 100)).toFixed(1))
        : 0;
    return {
        projectId,
        query: req,
        alwaysReadDocs,
        matchedSlices,
        obligations: computeObligations(entries, targetFiles),
        tokenBudget: { totalRepoTokens, alwaysReadTokens, onDemandSliceTokens, injectedTokens, savedPercent },
    };
}
function auditLocalKbCoverage(projectId, canonicalRoot) {
    const kb = scanLocalFourLayerKb(projectId, canonicalRoot);
    const entries = kb.entries;
    const healthIssues = [];
    const hasLivingIndex = fs.existsSync(path.join(canonicalRoot, ".ospec", "index.json"));
    const hasFeatureCatalog = fs.existsSync(path.join(canonicalRoot, "docs", "project", "feature-catalog.md")) ||
        fs.existsSync(path.join(canonicalRoot, ".ospec", "feature-catalog.md"));
    if (!hasLivingIndex || !hasFeatureCatalog) {
        healthIssues.push({
            path: "docs/project/feature-catalog.md",
            kind: "missing_index",
            severity: "info",
            detail: "尚未生成 L1 功能活目录与 .ospec/index.json 倒排索引",
        });
    }
    for (const e of entries) {
        if (e.overBudget) {
            healthIssues.push({
                path: e.path,
                kind: "l0_over_budget",
                severity: "warn",
                detail: `L0 必读文档当前 ${e.lineCount} 行（超过 150 行红线），建议将细则下沉至 .ospec/modules/`,
            });
        }
        if (e.layer === "L2_domain" && e.category !== "decisions" && (!e.affects || e.affects.length === 0)) {
            healthIssues.push({
                path: e.path,
                kind: "unbound_l2",
                severity: "info",
                detail: "该 L2 专项文档未声明 affects 代码路径",
            });
        }
    }
    const buckets = new Map();
    const walkCode = (absDir, relPref, depth) => {
        if (depth > 3 || !fs.existsSync(absDir))
            return;
        let items;
        try {
            items = fs.readdirSync(absDir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const it of items) {
            if (SKIP_DIRS.has(it.name) || isSensitive(it.name))
                continue;
            const full = path.join(absDir, it.name);
            const rel = `${relPref}/${it.name}`;
            if (it.isDirectory())
                walkCode(full, rel, depth + 1);
            else if (it.isFile() && /\.(ts|tsx|js|jsx|py|go|rs|java|cs|cpp|vue|svelte|sql)$/i.test(it.name) && !/\.test\.|\.spec\.|\.d\.ts$/i.test(it.name)) {
                const segs = rel.split("/");
                const area = segs.length >= 3 ? `${segs[0]}/${segs[1]}` : segs[0];
                const list = buckets.get(area) || [];
                list.push(rel);
                buckets.set(area, list);
            }
        }
    };
    for (const cr of ["src", "server", "shared", "app", "packages", "lib"]) {
        const abs = path.join(canonicalRoot, cr);
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory())
            walkCode(abs, cr, 1);
    }
    const activeDocs = entries.filter((e) => (e.layer === "L2_domain" || e.layer === "L0_always") && e.docStatus !== "deprecated");
    const areas = Array.from(buckets.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([area, files]) => {
        const bound = new Set();
        for (const doc of activeDocs) {
            for (const pref of doc.affects || []) {
                if (codePrefixMatches(pref, area) || files.some((f) => codePrefixMatches(pref, f)))
                    bound.add(doc.path);
            }
        }
        return {
            area,
            fileCount: files.length,
            sampleFiles: files.slice(0, 3),
            covered: bound.size > 0,
            boundDocs: Array.from(bound),
            suggestedDocPath: `.ospec/modules/${area.replace(/\//g, "-").toLowerCase()}.md`,
        };
    });
    const totalCodeAreas = areas.length;
    const coveredCodeAreas = areas.filter((a) => a.covered).length;
    return {
        projectId,
        coveragePercent: totalCodeAreas === 0 ? 100 : Math.round((coveredCodeAreas / totalCodeAreas) * 100),
        totalCodeAreas,
        coveredCodeAreas,
        areas,
        healthIssues,
        hasLivingIndex,
        hasFeatureCatalog,
    };
}
function rebuildLocalLivingIndex(projectId, projectName, canonicalRoot) {
    const kb = scanLocalFourLayerKb(projectId, canonicalRoot);
    const activeEntries = kb.entries.filter((e) => e.path !== "docs/project/feature-catalog.md");
    let totalSections = 0;
    const indexPayload = {
        ospecIndexVersion: "3.0",
        generatedAt: new Date().toISOString(),
        projectName,
        alwaysRead: activeEntries.filter((e) => e.layer === "L0_always").map((e) => ({
            path: e.path, title: e.title, lines: e.lineCount || 0, tokens: e.estimatedTokens || 0,
        })),
        documents: activeEntries.map((e) => ({
            path: e.path,
            title: e.title,
            layer: e.layer,
            category: e.category,
            readPolicy: e.readPolicy,
            status: e.docStatus,
            affects: e.affects || [],
            tokens: e.estimatedTokens || 0,
            sections: (e.sections || []).map((s) => {
                totalSections += 1;
                return { heading: s.heading, slug: s.slug, lines: [s.lineStart, s.lineEnd], affects: s.affects, features: s.featureSlugs, status: s.status, summary: s.summary };
            }),
        })),
    };
    const rows = [];
    for (const doc of activeEntries.filter((e) => e.layer === "L0_always" || e.layer === "L2_domain")) {
        const secs = doc.sections || [];
        const list = secs.length > 1 ? secs.filter((s, i) => i > 0 || (s.affects && s.affects.length > 0)) : secs;
        for (const sec of list.slice(0, 12)) {
            const slug = `${path.basename(doc.path, ".md")}/${sec.slug}`;
            const loc = `\`${doc.path}#L${sec.lineStart}-${sec.lineEnd}\``;
            const codeStr = sec.affects && sec.affects.length > 0
                ? sec.affects.slice(0, 2).map((a) => `\`${a}\``).join(", ") + (sec.affects.length > 2 ? ` (+${sec.affects.length - 2})` : "")
                : "-";
            const st = sec.status === "deprecated" ? "deprecated" : doc.layer === "L0_always" ? "always-read" : "active";
            const sum = String(sec.summary || doc.summary || sec.heading).replace(/\|/g, "｜").replace(/\r?\n/g, " ").slice(0, 90);
            rows.push(`| \`${slug}\` | ${doc.category} | ${loc} | ${codeStr} | ${st} | ${sum} |`);
        }
    }
    const catalogMd = [
        "---",
        `title: ${projectName} · 功能与知识活目录 (Feature Catalog)`,
        "status: active",
        "---",
        "",
        `# ${projectName} · 功能与知识活目录 (L1 Living Index)`,
        "",
        "> 由 Ospec 3.0 自动生成与维护。AI 客户端请先检索本表或 `.ospec/index.json`，仅按 `#L起-止` 行号按需读取命中章节，严禁全库通读。",
        "",
        "| 功能 / 章节标识 | 知识域 | 精准行段位置 | 绑定代码路径 (`affects`) | 策略/状态 | 一句话摘要 |",
        "| :--- | :--- | :--- | :--- | :--- | :--- |",
        ...(rows.length > 0 ? rows : ["| `bootstrap` | rules | `.ospec/rules.md#L1-L20` | - | always-read | 项目初始规则基线 |"]),
        "",
    ].join("\n");
    const ospecDir = path.join(canonicalRoot, ".ospec");
    fs.mkdirSync(ospecDir, { recursive: true });
    fs.writeFileSync(path.join(ospecDir, "index.json"), JSON.stringify(indexPayload, null, 2) + "\n", "utf8");
    const catalogDir = path.join(canonicalRoot, "docs", "project");
    fs.mkdirSync(catalogDir, { recursive: true });
    fs.writeFileSync(path.join(catalogDir, "feature-catalog.md"), catalogMd, "utf8");
    const refreshed = scanLocalFourLayerKb(projectId, canonicalRoot);
    return {
        indexedDocs: activeEntries.length,
        indexedSections: totalSections,
        catalogRows: rows.length,
        indexPath: ".ospec/index.json",
        catalogPath: "docs/project/feature-catalog.md",
        entries: refreshed.entries,
    };
}
