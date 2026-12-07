"use strict";

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const net = require("node:net");

const ilertModule = require("../index.js");
const { ILert } = ilertModule;
const { version } = require("../package.json");

let server;
let baseURL;
let requests;
let reply;

before(async () => {
    server = http.createServer((req, res) => {
        let body = "";
        req.setEncoding("utf8");
        req.on("data", (chunk) => {
            body += chunk;
        });
        req.on("end", () => {
            requests.push({ method: req.method, url: req.url, headers: req.headers, body });
            const { status = 200, data = { ok: true }, delayMs = 0 } = reply;
            const timer = setTimeout(() => {
                res.writeHead(status, { "content-type": "application/json" });
                res.end(req.method === "HEAD" ? undefined : JSON.stringify(data));
            }, delayMs);
            timer.unref();
        });
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseURL = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
    requests = [];
    reply = {};
});

function client(config = {}) {
    return new ILert({ baseURL, ...config });
}

function onlyRequest() {
    assert.equal(requests.length, 1, "expected exactly one request");
    return requests[0];
}

async function closedPort() {
    const s = http.createServer();
    await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
    const { port } = s.address();
    await new Promise((resolve) => s.close(resolve));
    return port;
}

describe("module", () => {

    it("exports the client as ILert and as default", () => {
        assert.equal(typeof ILert, "function");
        assert.equal(ilertModule.default, ILert);
    });

    it("uses the ilert API with a 25 s timeout by default", () => {
        const ilert = new ILert();
        assert.equal(ilert._client.defaults.baseURL, "https://api.ilert.com/api");
        assert.equal(ilert._client.defaults.timeout, 25000);
    });

    it("takes baseURL and timeoutMs from the config", () => {
        const ilert = new ILert({ baseURL: "https://example.test/api", timeoutMs: 1000 });
        assert.equal(ilert._client.defaults.baseURL, "https://example.test/api");
        assert.equal(ilert._client.defaults.timeout, 1000);
        assert.equal(ilert._https.options.timeout, 1000);
    });

    it("accepts timeoutMs as a string, as 4.0.0 did", () => {
        const ilert = new ILert({ timeoutMs: "1000" });
        assert.equal(ilert._client.defaults.timeout, 1000);
        assert.equal(ilert._https.options.timeout, 1000);
    });

    it("exposes the event type and state constants", () => {
        assert.deepEqual(ILert.EVENT_TYPES, { ALERT: "ALERT", ACCEPT: "ACCEPT", RESOLVE: "RESOLVE" });
        assert.deepEqual(ILert.ALERT_STATES, { PENDING: "PENDING", ACCEPTED: "ACCEPTED", RESOLVED: "RESOLVED" });
        assert.deepEqual(ILert.INCIDENT_STATES, {
            INVESTIGATING: "INVESTIGATING",
            IDENTIFIED: "IDENTIFIED",
            MONITORING: "MONITORING",
            RESOLVED: "RESOLVED",
        });
    });
});

describe("headers and authentication", () => {

    it("sends JSON headers and the library version", async () => {
        await client().user().current();
        const { headers } = onlyRequest();
        assert.equal(headers.accept, "application/json");
        assert.equal(headers["content-type"], "application/json");
        assert.equal(headers.useragent, `ilert-js/${version}`);
    });

    it("sends no credentials when none are configured", async () => {
        await client().user().current();
        const { headers } = onlyRequest();
        assert.equal(headers.authorization, undefined);
        assert.equal(headers["x-ilert-client"], undefined);
    });

    it("adds the Bearer prefix to an API key without it", async () => {
        await client({ apiKey: "il1api123" }).user().current();
        assert.equal(onlyRequest().headers.authorization, "Bearer il1api123");
    });

    it("keeps an API key that already has the Bearer prefix", async () => {
        await client({ apiKey: "Bearer il1api123" }).user().current();
        assert.equal(onlyRequest().headers.authorization, "Bearer il1api123");
    });

    it("uses Basic authentication with tenant, username and password", async () => {
        await client({ tenant: "acme", username: "ops", password: "s3cret" }).user().current();
        const { headers } = onlyRequest();
        const expected = "Basic " + Buffer.from("ops@acme:s3cret").toString("base64");
        assert.equal(headers.authorization, expected);
        assert.match(headers["x-ilert-client"], /^js\/acme\//);
    });

    it("prefers the API key over Basic authentication", async () => {
        await client({ apiKey: "il1api123", tenant: "acme", username: "ops", password: "s3cret" }).user().current();
        assert.equal(onlyRequest().headers.authorization, "Bearer il1api123");
    });
});

describe("events", () => {

    it("posts an event with the integration key", async () => {
        await client().event().create("il1api0460d849fcdc753d4f", ILert.EVENT_TYPES.ALERT, "Disk full");
        const req = onlyRequest();
        assert.equal(req.method, "POST");
        assert.equal(req.url, "/api/v1/events");
        assert.deepEqual(JSON.parse(req.body), {
            apiKey: "il1api0460d849fcdc753d4f",
            eventType: "ALERT",
            summary: "Disk full",
        });
    });

    it("merges the optional fields into the event", async () => {
        await client().event().create("key", ILert.EVENT_TYPES.RESOLVE, "Disk full", {
            incidentKey: "host-1/disk",
            details: "95% used",
            priority: "LOW",
            links: [{ href: "https://example.test", text: "runbook" }],
            customDetails: { host: "host-1" },
        });
        assert.deepEqual(JSON.parse(onlyRequest().body), {
            apiKey: "key",
            eventType: "RESOLVE",
            summary: "Disk full",
            incidentKey: "host-1/disk",
            details: "95% used",
            priority: "LOW",
            links: [{ href: "https://example.test", text: "runbook" }],
            customDetails: { host: "host-1" },
        });
    });
});

describe("resources", () => {

    const cases = [
        ["current user", (c) => c.user().current(), "GET", "/api/users/current"],
        ["list alerts (defaults)", (c) => c.alert().get(), "GET", "/api/alerts?start-index=0&max-results=50&state=PENDING"],
        ["list alerts", (c) => c.alert().get(ILert.ALERT_STATES.ACCEPTED, 10, 5), "GET", "/api/alerts?start-index=10&max-results=5&state=ACCEPTED"],
        ["count alerts", (c) => c.alert().count(), "GET", "/api/alerts/count"],
        ["get alert", (c) => c.alert(42).get(), "GET", "/api/alerts/42"],
        ["alert notifications", (c) => c.alert(42).notifications(), "GET", "/api/alerts/42/notifications"],
        ["alert log entries", (c) => c.alert(42).logEntries(), "GET", "/api/alerts/42/log-entries"],
        ["assign alert", (c) => c.alert(42).assign(7), "PUT", "/api/alerts/42/assign?user-id=7"],
        ["accept alert", (c) => c.alert(42).accept(), "PUT", "/api/alerts/42/accept"],
        ["resolve alert", (c) => c.alert(42).resolve(), "PUT", "/api/alerts/42/resolve"],
        ["list incidents", (c) => c.incident().get(), "GET", "/api/incidents"],
        ["get incident", (c) => c.incident(9).get(), "GET", "/api/incidents/9"],
        ["delete incident", (c) => c.incident(9).delete(), "DELETE", "/api/incidents/9"],
    ];

    for (const [name, call, method, url] of cases) {
        it(`${name}: ${method} ${url}`, async () => {
            await call(client());
            const req = onlyRequest();
            assert.equal(req.method, method);
            assert.equal(req.url, url);
            assert.equal(req.body, "");
        });
    }

    it("update incident: PUT /api/incidents/9 with a JSON body", async () => {
        await client().incident(9).update({ summary: "Database slow", status: "MONITORING" });
        const req = onlyRequest();
        assert.equal(req.method, "PUT");
        assert.equal(req.url, "/api/incidents/9");
        assert.deepEqual(JSON.parse(req.body), { summary: "Database slow", status: "MONITORING" });
    });

    it("ping heartbeat: HEAD /api/heartbeats/<key> accepting text/plain", async () => {
        await client().heartbeat("il1hbt0460d849fcdc753").ping();
        const req = onlyRequest();
        assert.equal(req.method, "HEAD");
        assert.equal(req.url, "/api/heartbeats/il1hbt0460d849fcdc753");
        assert.equal(req.headers.accept, "text/plain");
    });

    it("call() encodes query parameters like Node's querystring", async () => {
        await client().call("get", null, "/alerts", { states: ["PENDING", "ACCEPTED"], q: "a b", empty: null });
        assert.equal(onlyRequest().url, "/api/alerts?states=PENDING&states=ACCEPTED&q=a%20b&empty=");
    });
});

describe("responses and errors", () => {

    it("resolves with status, headers and data and emits a response event", async () => {
        reply = { status: 201, data: { id: 1 } };
        const ilert = client();
        const events = [];
        ilert.on("response", (status, data) => events.push([status, data]));

        const response = await ilert.user().current();

        assert.deepEqual(Object.keys(response).sort(), ["data", "headers", "status"]);
        assert.equal(response.status, 201);
        assert.deepEqual(response.data, { id: 1 });
        assert.equal(response.headers["content-type"], "application/json");
        assert.deepEqual(events, [[201, { id: 1 }]]);
    });

    it("rejects with the axios error on an error status and emits a response event", async () => {
        reply = { status: 404, data: { message: "not found" } };
        const ilert = client();
        const events = [];
        ilert.on("response", (status, data) => events.push([status, data]));

        await assert.rejects(ilert.alert(1).get(), (error) => {
            assert.equal(error.isAxiosError, true);
            assert.equal(error.response.status, 404);
            assert.deepEqual(error.response.data, { message: "not found" });
            return true;
        });
        assert.deepEqual(events, [[404, { message: "not found" }]]);
    });

    it("rejects with the axios error on a timeout", async () => {
        reply = { delayMs: 500 };
        const ilert = client({ timeoutMs: 50 });
        const events = [];
        ilert.on("response", (status) => events.push(status));

        await assert.rejects(ilert.user().current(), (error) => {
            assert.equal(error.isAxiosError, true);
            assert.equal(error.code, "ECONNABORTED");
            return true;
        });
        assert.deepEqual(events, []);
    });

    for (const timeoutMs of [200, "200"]) {
        it(`rejects after timeoutMs (${JSON.stringify(timeoutMs)}) when a proxy does not answer the CONNECT request`, { timeout: 5000 }, async (t) => {
            const sockets = [];
            const proxy = net.createServer((socket) => sockets.push(socket));
            await new Promise((resolve) => proxy.listen(0, "127.0.0.1", resolve));
            const previous = process.env.https_proxy;
            process.env.https_proxy = `http://127.0.0.1:${proxy.address().port}`;
            t.after(() => {
                if (previous === undefined) {
                    delete process.env.https_proxy;
                } else {
                    process.env.https_proxy = previous;
                }
                sockets.forEach((socket) => socket.destroy());
                proxy.close();
            });
            const ilert = new ILert({ baseURL: "https://api.ilert.invalid/api", timeoutMs });
            const start = Date.now();

            await assert.rejects(ilert.user().current(), (error) => {
                assert.equal(error.isAxiosError, true);
                assert.equal(error.code, "ETIMEOUT");
                return true;
            });
            assert.ok(Date.now() - start < 2000, "the request outlived timeoutMs");
            assert.equal(sockets.length, 1, "the request did not go through the proxy");
        });
    }

    it("rejects with the axios error when the API is unreachable", async () => {
        const ilert = new ILert({ baseURL: `http://127.0.0.1:${await closedPort()}/api` });

        await assert.rejects(ilert.user().current(), (error) => {
            assert.equal(error.isAxiosError, true);
            assert.equal(error.code, "ECONNREFUSED");
            return true;
        });
    });
});
