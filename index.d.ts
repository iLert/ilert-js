declare module "ilert" {

    export interface ILertConfig {
        /** Base URL of the ilert API. Default: "https://api.ilert.com/api". */
        baseURL?: string | null | undefined;
        /** Legacy Basic authentication (only used when apiKey is not set): tenant (account) name. */
        tenant?: string | undefined;
        /** Legacy Basic authentication: user name. */
        username?: string | undefined;
        /** Legacy Basic authentication: password. */
        password?: string | undefined;
        /** ilert API key, sent as "Authorization: Bearer <apiKey>". The "Bearer " prefix is added if missing. */
        apiKey?: string | undefined;
        /** Request timeout in milliseconds. Default: 25000. */
        timeoutMs?: number | undefined;
    }

    export interface ILertResponse {
        status: number;
        headers: any;
        data: any;
    }

    export type ILertEventType = "ALERT" | "ACCEPT" | "RESOLVE";

    export type ILertPriorityType = "HIGH" | "LOW";

    /** @deprecated Not used by this library since 4.0.0. */
    export type ILertRegionType = "EU" | "US";

    /** @deprecated Not used by this library since 4.0.0 (uptime monitors were removed). */
    export type ILertCheckType = "http" | "tcp" | "udp" | "ping";

    export type ILertIncidentStates = "DECLARED" | "INVESTIGATING" | "IDENTIFIED" | "MONITORING" | "RESOLVED";

    export type ILertAlertStates = "PENDING" | "ACCEPTED" | "RESOLVED";

    export interface ILertImage {
        src?: string | null | undefined;
        href?: string | null | undefined;
        alt?: string | null | undefined;
    }

    export interface ILertLink {
        href?: string | null | undefined;
        text?: string | null | undefined;
    }

    export interface ILertEventCreateOptions {
        details?: string | null | undefined;
        incidentKey?: string | null | undefined;
        priority?: ILertPriorityType | null | undefined;
        images?: ILertImage[] | null | undefined;
        links?: ILertLink[] | null | undefined;
        customDetails?: any;
    }

    // The resource objects below are returned by the methods of ILert (event(), alert(id), ...).
    // The package does not export them as classes.

    export interface Event {
        /**
         * Sends an event to an alert source.
         * @param apiKey the integration key of the alert source (not the ilert API key)
         */
        create(apiKey: string, eventType: ILertEventType, summary: string,
            optional?: ILertEventCreateOptions | null): Promise<ILertResponse>;
    }

    export interface User {
        current(): Promise<ILertResponse>;
    }

    /** @deprecated Not used by this library since 4.0.0 (uptime monitors were removed). */
    export interface ILertCheckParams {
        host?: string | null | undefined;
        port?: number | null | undefined;
        url?: string | null | undefined;
    }

    export interface Incident {
        get(): Promise<ILertResponse>;
    }

    export interface IncidentItem {
        get(): Promise<ILertResponse>;
        update(incident: any): Promise<ILertResponse>;
        delete(): Promise<ILertResponse>;
    }

    export interface Alert {
        get(state?: ILertAlertStates | null, offset?: number | null, limit?: number | null): Promise<ILertResponse>;
        count(): Promise<ILertResponse>;
    }

    export interface AlertItem {
        get(): Promise<ILertResponse>;
        notifications(): Promise<ILertResponse>;
        logEntries(): Promise<ILertResponse>;
        assign(userId: number | string): Promise<ILertResponse>;
        accept(): Promise<ILertResponse>;
        resolve(): Promise<ILertResponse>;
    }

    export interface Heartbeat {
    }

    export interface HeartbeatItem {
        ping(): Promise<ILertResponse>;
    }

    export class ILert {
        static readonly EVENT_TYPES: {
            readonly ALERT: "ALERT";
            readonly ACCEPT: "ACCEPT";
            readonly RESOLVE: "RESOLVE";
        };
        static readonly ALERT_STATES: {
            readonly PENDING: "PENDING";
            readonly ACCEPTED: "ACCEPTED";
            readonly RESOLVED: "RESOLVED";
        };
        static readonly INCIDENT_STATES: {
            readonly INVESTIGATING: "INVESTIGATING";
            readonly IDENTIFIED: "IDENTIFIED";
            readonly MONITORING: "MONITORING";
            readonly RESOLVED: "RESOLVED";
        };
        constructor(config?: ILertConfig);
        /**
         * Sends a request to the ilert API.
         * @param body request body, sent as JSON; null for none
         * @param url path relative to baseURL, e.g. "/alerts"
         * @param query query parameters, appended to the URL
         */
        call(method: string, body: any, url: string, query?: any): Promise<ILertResponse>;
        event(): Event;
        user(): User;
        alert(id?: null): Alert;
        alert(id: number | string): AlertItem;
        alert(id?: number | string | null): Alert | AlertItem;
        incident(id?: null): Incident;
        incident(id: number | string): IncidentItem;
        incident(id?: number | string | null): Incident | IncidentItem;
        heartbeat(id?: null): Heartbeat;
        heartbeat(id: number | string): HeartbeatItem;
        heartbeat(id?: number | string | null): Heartbeat | HeartbeatItem;
        /** "response" is emitted for every HTTP response, including error responses, with its status and body. */
        on(event: "response", listener: (status: number, data: any) => void): this;
        once(event: "response", listener: (status: number, data: any) => void): this;
        off(event: "response", listener: (status: number, data: any) => void): this;
    }
}
