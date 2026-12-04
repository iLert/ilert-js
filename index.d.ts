declare module "ilert" {

    export interface ILertConfig {
        /** Default: "https://api.ilert.com/api". */
        baseURL?: string | null | undefined;
        /** Account name for legacy Basic authentication, which is used only when apiKey is not set. */
        tenant?: string | undefined;
        username?: string | undefined;
        password?: string | undefined;
        /** Sent as "Authorization: Bearer <apiKey>"; the "Bearer " prefix is added if missing. */
        apiKey?: string | undefined;
        /** Default: 25000. */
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

    // Interfaces, not classes: the package does not export these as values.

    export interface Event {
        /** @param apiKey the integration key of the alert source, not the ilert API key */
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
         * @param body sent as JSON; null for none
         * @param url path relative to baseURL, e.g. "/alerts"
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
        /** "response" is emitted for every HTTP response, including error responses. */
        on(event: "response", listener: (status: number, data: any) => void): this;
        once(event: "response", listener: (status: number, data: any) => void): this;
        off(event: "response", listener: (status: number, data: any) => void): this;
    }
}
