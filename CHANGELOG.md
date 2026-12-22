# ilert-js CHANGELOG

## 2026-12-23, Version 4.0.1

Upgrading from 4.0.0 may require changes: a proxy has to support CONNECT, npm's proxy settings are no longer read, and some TypeScript code needs to be adjusted. The entries below say what to change.

* updated axios from 1.6.5 to ^1.22.0, which fixes the published security advisories for the older version
* **security**: with a proxy set in the environment, 4.0.0 and earlier versions sent each HTTPS request to the proxy as a plain HTTP request. The proxy could read and change the requests and responses, and so could anyone on the network path to it when the connection to the proxy was not encrypted (with an `http://` proxy URL, and before 4.0.0 always). That includes the `Authorization` header with the API key, or with `tenant`, `username` and `password` the user's password; the integration key in the body of each event; the heartbeat key in the path of each ping; and keys in responses, such as the integration key of the alert source that alert responses include. 4.0.1 tunnels HTTPS requests through the proxy with CONNECT, so the proxy needs to support it, and a proxy that inspects TLS needs its CA certificate trusted by Node.js, for example with `NODE_EXTRA_CA_CERTS`. If your requests went through a proxy that you do not fully trust, rotate the API key or change the password, and regenerate the integration keys the client sent or received
* the proxy is taken from `HTTPS_PROXY` (or `ALL_PROXY`) and `NO_PROXY`, in upper or lower case. npm's proxy settings (`npm_config_https_proxy`, `npm_config_proxy`, `npm_config_no_proxy`), which 4.0.0 also used, for example in `npm start`, are no longer read; set `HTTPS_PROXY` and `NO_PROXY` instead
* removed the `querystring` package dependency; the client always used Node's built-in `querystring` module, so query strings are unchanged
* network errors and timeouts now reject with the axios error instead of a `TypeError` ("Cannot read properties of undefined"). `timeoutMs` also limits the wait for a proxy to open the tunnel; that timeout rejects with the code `ETIMEOUT`; other timeouts before the response headers arrive reject with `ECONNABORTED`
* fixed the TypeScript definitions, which did not match the package: `index.d.ts` no longer has syntax errors; event types, priorities and states are string literal types; `ILert.EVENT_TYPES`, `ILert.ALERT_STATES` and `ILert.INCIDENT_STATES` are declared; `alert(id)`, `incident(id)` and `heartbeat(id)` return the item type for an ID and accept numeric or string IDs; the `response` event is declared; the values that 4.0.0 declared as nullable (`:? string`) accept `null` and `undefined`, so code that reads them back and checks only for `null` needs to check for `undefined` too; `ILertIncidentStates` also includes `"DECLARED"`, as the API's incident status does, while `ILert.INCIDENT_STATES` does not list it
* the enums and resource classes that the 4.0.0 definitions declared (`ILertEventType`, `AlertItem`, ...) were never exported by the package, so using them as values failed at runtime. They are now types only, and code that used them as types may need a change: in a type, write `"ALERT"` for `ILertEventType.ALERT` and `ILertEventType` for `keyof typeof ILertEventType`; with `verbatimModuleSyntax`, import the resource types with `import type`; with `isolatedModules`, re-export them with `export type`
* as `alert()` and `alert(id)` now have different return types, TypeScript code that assigns both to one variable needs to declare its type, for example `Alert | AlertItem`; the same applies to `incident()` and `heartbeat()`. Classes that extend `ILert` and override these methods need the new signatures; objects declared as `ILert`, and classes that implement it, also need `on`, `once` and `off`
* package.json `license` is now `(MIT OR Apache-2.0)` instead of `MIT`, matching the README and the license files; `LICENSE-APACHE` now contains the full license text
* package.json lists the published files (`files`) instead of excluding others in `.npmignore`; the package contains the same files as 4.0.0
* releases are published from GitHub Actions with npm provenance
* the tests run offline against a local HTTP server; the live API tests are opt-in (`ILERT_LIVE_TEST=1`)

## 2024-01-08, Version 4.0.0

* **BREAKING** adjusted API to versionless /api/x api calls
* **BREAKING** the former incident resource is now the alert resource, which makes room for the new incident resource; see [Renaming incidents to alerts](https://docs.ilert.com/developer-docs/api-version-history#renaming-incidents-to-alerts) for details
* **BREAKING** removed uptime monitor resource
* updated dependencies
* auto adding bearer prefix
* raised the default request timeout from 15000 to 25000 ms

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
