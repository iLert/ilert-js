declare module "ilert" {

    export interface ILertConfig {
        /** Base URL of the ilert API. Default: "https://api.ilert.com/api". */
        baseURL?: string;
        /** Legacy Basic authentication (only used when apiKey is not set): tenant (account) name. */
        tenant?: string;
        /** Legacy Basic authentication: user name. */
        username?: string;
        /** Legacy Basic authentication: password. */
        password?: string;
        /** ilert API key, sent as "Authorization: Bearer <apiKey>". The "Bearer " prefix is added if missing. */
        apiKey?: string;
        /** Request timeout in milliseconds. Default: 25000. */
        timeoutMs?: number;
    }

    export interface ILertResponse {
        status: number;
        headers: any;
        data: any;
    }

    export type ILertEventType = "ALERT" | "ACCEPT" | "RESOLVE";

    export type ILertPriorityType = "HIGH" | "LOW";

    /** @deprecated Not used by this library since 4.0.0. */
    export enum ILertRegionType {
        EU,
        US
    }

    /** @deprecated Not used by this library since 4.0.0 (uptime monitors were removed). */
    export enum ILertCheckType {
        http,
        tcp,
        udp,
        ping
    }

    export type ILertIncidentStates = "INVESTIGATING" | "IDENTIFIED" | "MONITORING" | "RESOLVED";

    export type ILertAlertStates = "PENDING" | "ACCEPTED" | "RESOLVED";

    export interface ILertImage {
        src?: string;
        href?: string;
        alt?: string;
    }

    export interface ILertLink {
        href?: string;
        text?: string;
    }

    export interface ILertEventCreateOptions {
        details?: string;
        incidentKey?: string;
        priority?: ILertPriorityType;
        images?: ILertImage[];
        links?: ILertLink[];
        customDetails?: any;
    }

    export class Event {
        constructor(ilert: ILert);
        /**
         * Sends an event to an alert source.
         * @param apiKey the integration key of the alert source (not the ilert API key)
         */
        create(apiKey: string, eventType: ILertEventType, summary: string,
            optional?: ILertEventCreateOptions): Promise<ILertResponse>;
    }

    export class User {
        constructor(ilert: ILert);
        current(): Promise<ILertResponse>;
    }

    /** @deprecated Not used by this library since 4.0.0 (uptime monitors were removed). */
    export interface ILertCheckParams {
        host?: string;
        port?: number;
        url?: string;
    }

    export class Incident {
        constructor(ilert: ILert);
        get(): Promise<ILertResponse>;
    }

    export class IncidentItem {
        constructor(ilert: ILert, id: number | string);
        get(): Promise<ILertResponse>;
        update(incident: any): Promise<ILertResponse>;
        delete(): Promise<ILertResponse>;
    }

    export class Alert {
        constructor(ilert: ILert);
        get(state?: ILertAlertStates, offset?: number, limit?: number): Promise<ILertResponse>;
        count(): Promise<ILertResponse>;
    }

    export class AlertItem {
        constructor(ilert: ILert, id: number | string);
        get(): Promise<ILertResponse>;
        notifications(): Promise<ILertResponse>;
        logEntries(): Promise<ILertResponse>;
        assign(userId: number | string): Promise<ILertResponse>;
        accept(): Promise<ILertResponse>;
        resolve(): Promise<ILertResponse>;
    }

    export class Heartbeat {
        constructor(ilert: ILert);
    }

    export class HeartbeatItem {
        constructor(ilert: ILert, id: number | string);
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
        incident(id?: null): Incident;
        incident(id: number | string): IncidentItem;
        heartbeat(id?: null): Heartbeat;
        heartbeat(id: number | string): HeartbeatItem;
    }
}
