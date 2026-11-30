# ilert-js

[![CI](https://github.com/iLert/ilert-js/actions/workflows/ci.yml/badge.svg)](https://github.com/iLert/ilert-js/actions/workflows/ci.yml)

The official Node.js client for the [ilert](https://www.ilert.com) REST API. It sends events to alert sources, pings legacy heartbeat alert sources, and reads and changes alerts, incidents and the current user. Every call returns a promise with the HTTP status, headers and parsed JSON body.

## Requirements

- Node.js. CI tests Node.js 22, 24 and 26. The client uses Node's `https` module, so it does not run in browsers.
- An ilert API key for the REST API calls (alerts, incidents, users). Sending events and pinging heartbeats only needs the integration key of the alert source.

## Install

```sh
npm install ilert
```

## Configuration

Pass an options object to `new ILert(options)`. All options are optional.

| Option | Default | Description |
| --- | --- | --- |
| `apiKey` | none | ilert API key. Sent as `Authorization: Bearer <apiKey>`; the `Bearer ` prefix is added if the key does not start with it. |
| `baseURL` | `https://api.ilert.com/api` | Base URL of the ilert API. |
| `timeoutMs` | `25000` | Request timeout in milliseconds. |
| `tenant`, `username`, `password` | none | Legacy Basic authentication (`username@tenant:password`), used only when `apiKey` is not set and `tenant` is. Prefer an API key. |

## Usage

```js
const { ILert } = require("ilert");
// or, in an ES module: import { ILert } from "ilert";

const ilert = new ILert({ apiKey: process.env.ILERT_API_KEY });
```

Every method returns a promise that resolves to `{ status, headers, data }`, where `data` is the parsed JSON response. For a non-2xx response, a timeout or a network error, the promise rejects with the [axios](https://axios-http.com) error; for HTTP errors, `error.response.status` and `error.response.data` hold the API's answer.

### Events

Create, accept and resolve alerts through an API alert source. The first argument is the integration key of the alert source, not your API key.

```js
const integrationKey = "il1api0460d849fcdc753d4f";

// open an alert (or add to the open alert with the same incidentKey)
const { data } = await ilert.event().create(
  integrationKey,
  ILert.EVENT_TYPES.ALERT,
  "Disk full on host-1",
  {
    incidentKey: "host-1/disk", // optional: groups events and identifies the alert to accept or resolve
    details: "95% used on /var", // optional
    priority: "HIGH", // optional: "HIGH" or "LOW"
  }
);

// accept or resolve it later with the same incidentKey
await ilert.event().create(integrationKey, ILert.EVENT_TYPES.RESOLVE, "Disk ok on host-1", {
  incidentKey: "host-1/disk",
});
```

The optional object can also hold `images` (`[{ src, href, alt }]`), `links` (`[{ href, text }]`) and `customDetails` (any JSON value). It is merged into the event body as is, which is posted to `/api/v1/events`.

### Alerts

```js
// list alerts: state ("PENDING", "ACCEPTED" or "RESOLVED"), offset, limit
// (defaults: "PENDING", 0, 50)
const { data: alerts } = await ilert.alert().get(ILert.ALERT_STATES.PENDING, 0, 25);
const { data: count } = await ilert.alert().count();

const alert = ilert.alert(45678); // alert ID
await alert.get();
await alert.notifications();
await alert.logEntries();
await alert.assign(1234); // user ID
await alert.accept();
await alert.resolve();
```

### Incidents

```js
const { data: incidents } = await ilert.incident().get();

const { data: incident } = await ilert.incident(12345).get(); // incident ID
await ilert.incident(12345).update({ ...incident, summary: "Database replication delayed" }); // PUT, JSON body
```

### Heartbeats

`ping()` pings a legacy heartbeat alert source (an alert source of type Heartbeat, key `il1hbt...`) at `/api/heartbeats/<key>`. It needs no API key.

```js
// the integration key of the legacy heartbeat alert source
await ilert.heartbeat("il1hbt0460d849fcdc753").ping();
```

[Heartbeat monitors](https://docs.ilert.com/alerting/heartbeat-monitoring) are pinged at a different address, `https://beat.ilert.com/api/pings/<key>`, which this library does not call. Ping them with any HTTP client:

```js
await fetch(`https://beat.ilert.com/api/pings/${heartbeatMonitorKey}`);
```

### Current user

```js
const { data: me } = await ilert.user().current();
```

### Other endpoints

`call(method, body, path, query)` sends any request to the [ilert REST API](https://docs.ilert.com/developer-docs/rest-api/api-reference) with the same authentication. `path` is relative to `baseURL`, `body` is sent as JSON (`null` for none), and array values in `query` become repeated parameters.

```js
const { data } = await ilert.call("get", null, "/alerts", {
  states: ["PENDING", "ACCEPTED"],
  "max-results": 10,
});
```

## TypeScript

Type definitions ship with the package (`index.d.ts`):

```ts
import { ILert, ILertResponse } from "ilert";

const ilert = new ILert({ apiKey: process.env.ILERT_API_KEY });
const response: ILertResponse = await ilert.alert(45678).accept();
```

`data` is typed as `any`; see the [API reference](https://docs.ilert.com/developer-docs/rest-api/api-reference) for the response fields.

## Versioning

Releases follow [semantic versioning](https://semver.org). They are published to [npm](https://www.npmjs.com/package/ilert) from a `vX.Y.Z` tag by the release workflow in this repository, after the tests pass, and are listed under [GitHub releases](https://github.com/iLert/ilert-js/releases). From 4.0.1 on, npm packages carry a provenance attestation that links them to the workflow run.

`npm install ilert` records a caret range (`^4.0.1`) in `package.json`, which takes minor and patch releases. Use `npm install --save-exact ilert@4.0.1` to pin one version.

Version 4 uses ilert's versionless API paths (`/api/alerts`, `/api/incidents`, ...); see [CHANGELOG.md](CHANGELOG.md) for the changes from 3.x.

## Development

```sh
npm ci
npm test            # offline tests against a local HTTP server
npm run test:types  # type-checks index.d.ts
```

The live tests in `test/live.test.js` call the real ilert API and create, accept and resolve alerts, so run them against a test account only. They are skipped unless `ILERT_LIVE_TEST=1` is set:

```sh
ILERT_LIVE_TEST=1 \
ILERT_API_KEY=... \
ILERT_INTEGRATION_KEY=... \
ILERT_HEARTBEAT_KEY=... \
node --test test/live.test.js
```

`ILERT_INTEGRATION_KEY` is the key of an API alert source in that account that uses **Default grouping** (one alert per alert key); with time-based grouping the test events are merged into one alert. `ILERT_HEARTBEAT_KEY` is the key of a legacy heartbeat alert source and is optional (its test is skipped without it), and `ILERT_BASE_URL` overrides the API base URL.

## Support

- Bugs and feature requests: [GitHub issues](https://github.com/iLert/ilert-js/issues).
- ilert customers: [support@ilert.com](mailto:support@ilert.com), see [Contact](https://docs.ilert.com/knowledge-base/contact).
- Security issues: see [SECURITY.md](SECURITY.md).

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT) at your option.
