# ilert-js CHANGELOG

## 2026-11-30, Version 4.0.1

* updated axios from 1.6.5 to ^1.21.1, which fixes the published security advisories for the older version. axios changed its proxy handling in between (proxy environment variables, HTTPS through CONNECT proxies): if you route requests through `HTTP_PROXY`/`HTTPS_PROXY`, check that it still works
* removed the `querystring` package dependency; the client always used Node's built-in `querystring` module, so query strings are unchanged
* network errors and timeouts now reject with the axios error instead of a `TypeError` ("Cannot read properties of undefined")
* fixed the TypeScript definitions: `index.d.ts` no longer has syntax errors; event types, priorities and states are string types that match the values the API uses; `ILert.EVENT_TYPES`, `ILert.ALERT_STATES` and `ILert.INCIDENT_STATES` are declared; `alert(id)`, `incident(id)` and `heartbeat(id)` return the item type and accept numeric or string IDs
* package.json `license` is now `(MIT OR Apache-2.0)`, matching the license files
* the npm package now contains only the library, its types, the README and the license files
* releases are published from GitHub Actions with npm provenance
* the tests run offline against a local HTTP server; the live API tests are opt-in (`ILERT_LIVE_TEST=1`)

## 2024-01-08, Version 4.0.0

* **BREAKING** adjusted API to versionless /api/x api calls
* **BREAKING** transition incident to alert to make room for the new "incident" object see [Dropping URL versions globally](https://docs.ilert.com/developer-docs/api-version-history#dropping-url-versions-globally) for more information (basically old incident is now alert and new incident is now incident)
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
