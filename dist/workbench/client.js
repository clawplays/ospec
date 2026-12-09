"use strict";
const __ospecModuleTag = {};
void __ospecModuleTag;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkbenchClient = void 0;
const { normalizeWorkbenchUrl } = require("./config");
class WorkbenchClient {
    constructor(workbenchUrl, token = null) {
        const norm = normalizeWorkbenchUrl(workbenchUrl);
        if (!norm) {
            throw new Error("Workbench URL is required");
        }
        this.baseUrl = norm;
        this.token = token || null;
    }
    async request(method, pathname, body) {
        const url = `${this.baseUrl}${pathname}`;
        const headers = {
            Accept: "application/json",
        };
        if (this.token) {
            headers.Authorization = `Bearer ${this.token}`;
        }
        if (body !== undefined) {
            headers["Content-Type"] = "application/json";
        }
        let res;
        try {
            res = await fetch(url, {
                method,
                headers,
                body: body !== undefined ? JSON.stringify(body) : undefined,
            });
        }
        catch (err) {
            throw new Error(`无法连接 Ospec (${this.baseUrl}): ${err instanceof Error ? err.message : String(err)}`);
        }
        const text = await res.text();
        let data = null;
        if (text) {
            try {
                data = JSON.parse(text);
            }
            catch {
                data = { raw: text };
            }
        }
        if (!res.ok) {
            const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
            const code = data && data.code ? ` [${data.code}]` : "";
            throw new Error(`Ospec 请求失败 (${res.status})${code}: ${msg}`);
        }
        return data;
    }
    getManifest() {
        return this.request("GET", "/api/connect/manifest");
    }
    pairMember(payload) {
        return this.request("POST", "/api/connect/pair", payload);
    }
    bindOrCreateProject(payload) {
        return this.request("POST", "/api/gateway/projects/bind-or-create", payload);
    }
    getProjectBrief(projectId) {
        return this.request("GET", `/api/projects/${encodeURIComponent(projectId)}/brief`);
    }
    createStage(projectId, payload) {
        return this.request("POST", `/api/gateway/projects/${encodeURIComponent(projectId)}/stages`, payload);
    }
    planTasks(projectId, payload) {
        return this.request("POST", `/api/gateway/projects/${encodeURIComponent(projectId)}/tasks`, payload);
    }
    parseSpec(projectId, payload) {
        return this.request("POST", `/api/gateway/projects/${encodeURIComponent(projectId)}/spec/parse`, payload);
    }
    applySpec(projectId, payload) {
        return this.request("POST", `/api/gateway/projects/${encodeURIComponent(projectId)}/spec/apply`, payload);
    }
    getWaves(projectId) {
        return this.request("GET", `/api/gateway/projects/${encodeURIComponent(projectId)}/waves`);
    }
    updateTaskArtifacts(taskId, payload) {
        return this.request("PATCH", `/api/gateway/tasks/${encodeURIComponent(taskId)}/artifacts`, payload);
    }
    listTasks(params = {}) {
        const qs = new URLSearchParams();
        if (params.projectId)
            qs.set("projectId", params.projectId);
        if (params.status)
            qs.set("status", params.status);
        if (params.claimableOnly)
            qs.set("claimableOnly", "true");
        if (params.limit)
            qs.set("limit", String(params.limit));
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        return this.request("GET", `/api/gateway/tasks${suffix}`);
    }
    claimTask(taskId, payload = {}) {
        return this.request("POST", `/api/gateway/tasks/${encodeURIComponent(taskId)}/claim`, payload);
    }
    claimNextTask(payload = {}) {
        return this.request("POST", "/api/gateway/tasks/claim-next", payload);
    }
    getTaskPacket(taskId) {
        return this.request("GET", `/api/gateway/tasks/${encodeURIComponent(taskId)}/packet`);
    }
    heartbeatRun(runId, payload) {
        return this.request("POST", `/api/gateway/runs/${encodeURIComponent(runId)}/heartbeat`, payload);
    }
    submitRun(runId, payload) {
        return this.request("POST", `/api/gateway/runs/${encodeURIComponent(runId)}/submit`, payload);
    }
    reportBlocker(runId, payload) {
        return this.request("POST", `/api/gateway/runs/${encodeURIComponent(runId)}/blocker`, payload);
    }
    releaseRun(runId, payload) {
        return this.request("POST", `/api/gateway/runs/${encodeURIComponent(runId)}/release`, payload);
    }
    locateKnowledge(params = {}) {
        const qs = new URLSearchParams();
        if (params.projectId)
            qs.set("projectId", params.projectId);
        if (params.q)
            qs.set("q", params.q);
        if (params.feature)
            qs.set("feature", params.feature);
        if (params.file)
            qs.set("file", params.file);
        if (params.limit)
            qs.set("limit", String(params.limit));
        const suffix = qs.toString() ? `?${qs.toString()}` : "";
        return this.request("GET", `/api/knowledge/locate${suffix}`);
    }
    proposeKnowledge(payload) {
        return this.request("POST", "/api/knowledge/propose", payload);
    }
    createQuickChange(projectId, payload) {
        return this.request("POST", `/api/projects/${encodeURIComponent(projectId)}/workflows/change`, payload);
    }
    archiveWorkflowRecord(projectId, payload) {
        return this.request("POST", `/api/projects/${encodeURIComponent(projectId)}/workflows/archive`, payload);
    }
    evaluateTask(projectId, taskId, payload = {}) {
        return this.request("POST", `/api/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/evaluate`, payload);
    }
    getTaskHandoff(projectId, taskId) {
        return this.request("GET", `/api/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/handoff`);
    }
    getCollisionRadar(projectId) {
        return this.request("GET", `/api/projects/${encodeURIComponent(projectId)}/collision-radar`);
    }
}
exports.WorkbenchClient = WorkbenchClient;
