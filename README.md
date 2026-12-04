<p align="center">
  <a href="https://www.ilert.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/iLert/ilert-js/HEAD/.github/assets/ilert-logo-dark-mode.svg">
      <img alt="ilert" src="https://raw.githubusercontent.com/iLert/ilert-js/HEAD/.github/assets/ilert-logo.svg" width="160">
    </picture>
  </a>
</p>

<h1 align="center">ilert Node.js client</h1>

<p align="center">
  The official Node.js client for the ilert REST API.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/ilert"><img alt="npm" src="https://img.shields.io/npm/v/ilert"></a>
  <a href="https://github.com/iLert/ilert-js/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/iLert/ilert-js/actions/workflows/ci.yml/badge.svg?branch=master"></a>
  <a href="#typescript"><img alt="TypeScript types included" src="https://img.shields.io/badge/types-included-blue"></a>
  <a href="#license"><img alt="License: MIT OR Apache-2.0" src="https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue"></a>
</p>

<p align="center">
  <a href="#usage">Usage</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="https://docs.ilert.com/developer-docs/rest-api/api-reference">ilert API reference</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

ilert-js sends events to ilert alert sources, pings legacy heartbeat alert sources, reads and changes alerts and incidents, and reads the current user. Every call returns a promise with the HTTP status, headers and parsed JSON body.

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
| `apiKey` | none | ilert API key. Sent as `Authorization: Bearer <apiKey>`; the `Bearer` prefix is added if the key does not start with it. |
| `baseURL` | `https://api.ilert.com/api` | Base URL of the ilert API. |
| `timeoutMs` | `25000` | Request timeout in milliseconds. `0` also means 25000. |
| `tenant`, `username`, `password` | none | Legacy Basic authentication (`username@tenant:password`), used only when `apiKey` is not set and `tenant` is. The ilert API reference documents only API keys, so use `apiKey`. |

Behind a proxy, set `HTTPS_PROXY` (or `ALL_PROXY`) and, for hosts to reach directly, `NO_PROXY`. Requests are tunneled through the proxy with CONNECT.

## Usage

```js
const { ILert } = require("ilert");
// or, in an ES module: import { ILert } from "ilert";

const ilert = new ILert({ apiKey: process.env.ILERT_API_KEY });
```

Every method returns a promise that resolves to `{ status, headers, data }`, where `data` is the parsed JSON response. For a non-2xx response, a timeout or a network error, the promise rejects with the [axios](https://www.npmjs.com/package/axios) error; for HTTP errors, `error.response.status` and `error.response.data` hold the API's answer.

The client also emits a `response` event with the status and body of every HTTP response, including error responses:

```js
ilert.on("response", (status, data) => console.log("ilert answered", status));
```

### Events

Create, accept and resolve alerts through an API alert source. The first argument is the integration key of the alert source, not your API key.

```js
const integrationKey = process.env.ILERT_INTEGRATION_KEY; // e.g. "il1api0460d849fcdc753d4f"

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

The optional object can also hold `images` (`[{ src, href, alt }]`), `links` (`[{ href, text }]`) and `customDetails` (a JSON object). It is merged into the event body as is, which is posted to `/api/v1/events`. `incidentKey` is the name this endpoint uses for what the current API reference calls `alertKey`.

### Alerts

```js
// list alerts: state ("PENDING", "ACCEPTED" or "RESOLVED"), offset, limit
// (defaults when omitted: "PENDING", 0, 50; null is sent as an empty value)
const { data: alerts } = await ilert.alert().get(ILert.ALERT_STATES.PENDING, 0, 25);
// count() sends no filters; for a filtered count, use
// ilert.call("get", null, "/alerts/count", { states: ["PENDING"] })
const { data: { count } } = await ilert.alert().count();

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
// the first page only (the API's default is 10 incidents); for paging and filters, use call()
const { data: incidents } = await ilert.incident().get();

const { data: incident } = await ilert.incident(12345).get(); // incident ID
await ilert.incident(12345).update({ ...incident, summary: "Database replication delayed" }); // PUT, JSON body
```

### Heartbeats

`ping()` pings a legacy heartbeat alert source (an alert source of type Heartbeat, key `il1hbt...`) at `/api/heartbeats/<key>`. It needs no API key, and as it sends a HEAD request, `data` is empty.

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
import { ILert, type ILertResponse } from "ilert";

const ilert = new ILert({ apiKey: process.env.ILERT_API_KEY });
const response: ILertResponse = await ilert.alert(45678).accept();
```

`data` is typed as `any`; see the [API reference](https://docs.ilert.com/developer-docs/rest-api/api-reference) for the response fields.

## Versioning

Releases follow [semantic versioning](https://semver.org). A patch release that fixes a security issue or the type definitions can still need a change in your code; [CHANGELOG.md](CHANGELOG.md) says what to change.

Releases are published to [npm](https://www.npmjs.com/package/ilert) from a `vX.Y.Z` tag by the release workflow in this repository, after the tests pass, and are listed under [GitHub releases](https://github.com/iLert/ilert-js/releases). From 4.0.1 on, npm packages carry a provenance attestation that links them to the workflow run.

`npm install ilert` records a caret range (`^4.0.1`) in `package.json`, which takes minor and patch releases. Use `npm install --save-exact ilert@4.0.1` to pin one version.

Version 4 calls ilert's versionless API paths (`/api/alerts`, `/api/incidents`, ...), except for events, which it sends to `/api/v1/events`. See [CHANGELOG.md](CHANGELOG.md) for the changes from 3.x.

## Contributing

Bug reports, feature requests and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the tests, and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Support

- **Bugs and feature requests**: [GitHub issues](https://github.com/iLert/ilert-js/issues/new/choose).
- **ilert customers**: [support@ilert.com](mailto:support@ilert.com), see [contact options](https://docs.ilert.com/knowledge-base/contact).
- **Security vulnerabilities**: please report them privately, as described in [SECURITY.md](SECURITY.md).

## License

Licensed under either of the [Apache License, Version 2.0](LICENSE-APACHE) or the [MIT License](LICENSE-MIT), at your option.
