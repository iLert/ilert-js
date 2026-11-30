# ilert-js CHANGELOG

## 2026-11-30, Version 4.0.1

* updated axios from 1.6.5 to ^1.21.1, which fixes the published security advisories for the older version
* **security**: with a proxy set in `HTTPS_PROXY` or `ALL_PROXY`, 4.0.0 sent each HTTPS request to the proxy unencrypted, including the `Authorization` header with the API key. 4.0.1 tunnels requests through the proxy with CONNECT, so the proxy needs to support it. If your requests went through a proxy that you do not fully trust, rotate the API key
* removed the `querystring` package dependency; the client always used Node's built-in `querystring` module, so query strings are unchanged
* network errors and timeouts now reject with the axios error instead of a `TypeError` ("Cannot read properties of undefined")
* fixed the TypeScript definitions: `index.d.ts` no longer has syntax errors; event types, priorities and states are string literal types; `ILert.EVENT_TYPES`, `ILert.ALERT_STATES` and `ILert.INCIDENT_STATES` are declared; `alert(id)`, `incident(id)` and `heartbeat(id)` return the item type for an ID and accept numeric or string IDs; the `response` event is declared. Code that compiled against the 4.0.0 definitions still compiles, including `null` for optional values, except where it used the declared enums and resource classes (`ILertEventType.ALERT`, `new AlertItem(...)`), which the package never exported and which failed at runtime
* package.json `license` is now `(MIT OR Apache-2.0)`, matching the license files; `LICENSE-APACHE` now contains the full license text
* package.json lists the published files (`files`) instead of excluding others in `.npmignore`; the package contains the same files as 4.0.0
* releases are published from GitHub Actions with npm provenance
* the tests run offline against a local HTTP server; the live API tests are opt-in (`ILERT_LIVE_TEST=1`)

## 2024-01-08, Version 4.0.0

* **BREAKING** adjusted API to versionless /api/x api calls
* **BREAKING** the former incident resource is now the alert resource, which makes room for the new incident resource; see [Renaming incidents to alerts](https://docs.ilert.com/developer-docs/api-version-history#renaming-incidents-to-alerts) for details
* **BREAKING** removed uptime monitor resource
* updated dependencies
* auto adding bearer prefix

## 2020-06-09, Version 3.1.0

* added heartbeat endpoint

## 2020-05-22, Version 3.0.1

* added missing typescript definitions

## 2020-05-22, Version 3.0.0

* **BREAKING** adapted to a better single item api structure
* added more api endpoints (incidents)

## 2020-05-13, Version 2.0.0

* **BREAKING** switched to a simpler api structure
* added uptime monitor api

## 2020-05-13, Version 1.0.0

* providing initial package
