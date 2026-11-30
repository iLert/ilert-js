"use strict";

// Live tests against the real ilert API. They change data in the account they run against:
// they create, accept and resolve alerts through an API alert source. Use a test account.
//
// Skipped unless ILERT_LIVE_TEST=1. Then they need:
//   ILERT_API_KEY          ilert API key of a user in the test account
//   ILERT_INTEGRATION_KEY  integration key of an API alert source in that account that uses default grouping
//                          (one alert per alert key); other grouping modes merge the test events into one alert
//   ILERT_HEARTBEAT_KEY    (optional) integration key of a legacy heartbeat alert source (il1hbt...); its test is
//                          skipped without it. Heartbeat monitors are pinged at beat.ilert.com, which this library does not call.
//   ILERT_BASE_URL         (optional) API base URL, default https://api.ilert.com/api
//
// Events are queued (202 Accepted) and processed asynchronously, so the tests poll for the resulting alert state.

const { describe, it, before } = require("node:test");
const assert = require("node:assert/strict");
const { setTimeout: sleep } = require("node:timers/promises");

const { ILert } = require("../index.js");

const env = process.env;
const skip = env.ILERT_LIVE_TEST === "1" ? false : "set ILERT_LIVE_TEST=1 to run the live API tests";
const timeout = 120000;
const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 20;

describe("ilert API (live)", { skip }, () => {

    const runId = `ilert-js-${Date.now()}`;
    let client;
    let integrationKey;

    // Polls until fn() returns a truthy value and returns it.
    async function eventually(what, fn) {
        for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
            if (attempt > 0) {
                await sleep(POLL_INTERVAL_MS);
            }
            const result = await fn();
            if (result) {
                return result;
            }
        }
        assert.fail(`timed out waiting for ${what}`);
    }

    function findAlertByKey(state, alertKey) {
        return eventually(`a ${state} alert with alert key ${alertKey}`, async () => {
            const list = await client.alert().get(state, 0, 100);
            assert.equal(list.status, 200);
            assert.ok(list.data.every((a) => a.status === state), `the alert list contains alerts that are not ${state}`);
            return list.data.find((a) => a.alertKey === alertKey);
        });
    }

    function waitForStatus(id, status) {
        return eventually(`alert ${id} to be ${status}`, async () => {
            const response = await client.alert(id).get();
            assert.equal(response.status, 200);
            return response.data.status === status ? response.data : null;
        });
    }

    before(() => {
        for (const name of ["ILERT_API_KEY", "ILERT_INTEGRATION_KEY"]) {
            if (!env[name]) {
                throw new Error(`${name} must be set when ILERT_LIVE_TEST=1`);
            }
        }
        const config = { apiKey: env.ILERT_API_KEY };
        if (env.ILERT_BASE_URL) {
            config.baseURL = env.ILERT_BASE_URL;
        }
        client = new ILert(config);
        integrationKey = env.ILERT_INTEGRATION_KEY;
    });

    it("gets the current user", { timeout }, async () => {
        const response = await client.user().current();
        assert.equal(response.status, 200);
        assert.ok(response.data.id);
    });

    it("creates, accepts and resolves an alert through events", { timeout }, async () => {
        const incidentKey = `${runId}-events`;
        const send = async (eventType) => {
            const response = await client.event().create(integrationKey, eventType, `ilert-js live test ${incidentKey}`, {
                incidentKey,
                priority: "LOW",
                details: "created by the ilert-js live tests",
            });
            assert.equal(response.status, 202); // queued
        };

        await send(ILert.EVENT_TYPES.ALERT);
        const alert = await findAlertByKey(ILert.ALERT_STATES.PENDING, incidentKey);

        await send(ILert.EVENT_TYPES.ACCEPT);
        await waitForStatus(alert.id, ILert.ALERT_STATES.ACCEPTED);

        await send(ILert.EVENT_TYPES.RESOLVE);
        await waitForStatus(alert.id, ILert.ALERT_STATES.RESOLVED);
    });

    it("reads, assigns, accepts and resolves an alert through the REST API", { timeout }, async () => {
        const incidentKey = `${runId}-rest`;
        const created = await client.event().create(integrationKey, ILert.EVENT_TYPES.ALERT, `ilert-js live test ${incidentKey}`, {
            incidentKey,
            priority: "LOW",
        });
        assert.equal(created.status, 202);

        const { id } = await findAlertByKey(ILert.ALERT_STATES.PENDING, incidentKey);
        const item = client.alert(id);

        const got = await item.get();
        assert.equal(got.status, 200);
        assert.equal(got.data.alertKey, incidentKey);
        assert.equal((await item.notifications()).status, 200);
        assert.equal((await item.logEntries()).status, 200);

        const count = await client.alert().count();
        assert.equal(count.status, 200);
        assert.equal(typeof count.data.count, "number");

        const me = await client.user().current();
        assert.equal((await item.assign(me.data.id)).status, 200);
        assert.equal((await item.get()).data.assignedTo.id, me.data.id);

        assert.equal((await item.accept()).status, 200);
        await waitForStatus(id, ILert.ALERT_STATES.ACCEPTED);
        assert.equal((await item.resolve()).status, 200);
        await waitForStatus(id, ILert.ALERT_STATES.RESOLVED);
    });

    it("lists incidents", { timeout }, async () => {
        const response = await client.incident().get();
        assert.equal(response.status, 200);
        assert.ok(Array.isArray(response.data));
    });

    it("pings a legacy heartbeat alert source", { timeout, skip: env.ILERT_HEARTBEAT_KEY ? false : "ILERT_HEARTBEAT_KEY not set" }, async () => {
        const response = await client.heartbeat(env.ILERT_HEARTBEAT_KEY).ping();
        assert.equal(response.status, 202);
    });
});
