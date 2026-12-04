// Code written against the 4.0.0 type definitions that also works at runtime. 4.0.0 typed several
// optional values as `T | null` and alert(id?: string), incident(id?: number), heartbeat(id?: string);
// later definitions must keep accepting it.
import { ILert, ILertCheckParams, ILertConfig, ILertEventCreateOptions, ILertImage, ILertLink, ILertResponse,
    Alert, AlertItem, Incident, IncidentItem, Heartbeat, HeartbeatItem } from "ilert";

declare const maybeId: string | undefined;
declare const maybeNumber: number | undefined;

async function compat(): Promise<void> {
    // 4.0.0 required baseURL, so TypeScript users passed null
    const config: ILertConfig = { baseURL: null, apiKey: "il1api123" };
    const ilert = new ILert(config);

    const alertOrItem: Alert | AlertItem = ilert.alert(maybeId);
    const incidentOrItem: Incident | IncidentItem = ilert.incident(maybeNumber);
    const heartbeatOrItem: Heartbeat | HeartbeatItem = ilert.heartbeat(maybeId);
    void alertOrItem; void incidentOrItem; void heartbeatOrItem;

    await (ilert.alert("1") as AlertItem).accept();
    await (ilert.alert() as Alert).get(null, 0, 50);
    await (ilert.incident(5) as IncidentItem).get();
    await (ilert.heartbeat("il1hbt123") as HeartbeatItem).ping();

    const image: ILertImage = { src: "https://example.com/i.png", href: null, alt: null };
    const link: ILertLink = { href: "https://example.com", text: null };
    const options: ILertEventCreateOptions = {
        incidentKey: "k", details: null, priority: null, images: [image], links: [link], customDetails: null,
    };
    await ilert.event().create("il1api123", "ALERT", "summary", options);
    await ilert.event().create("il1api123", "ALERT", "summary", null);

    const response: ILertResponse = await ilert.call("get", null, "/alerts", null);
    void response;

    const check: ILertCheckParams = { host: null, port: null, url: null };
    void check;

    ilert.on("response", (status, data) => console.log(status, data));
}

void compat;
