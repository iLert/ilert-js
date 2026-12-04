// Compiled with `npm run test:types` (tsc --noEmit) to check index.d.ts against the documented usage.
import { ILert, ILertConfig, ILertResponse, ILertEventType, ILertAlertStates } from "ilert";

// Such as process.env.ILERT_API_KEY. Optional values accept undefined also with exactOptionalPropertyTypes.
declare const maybeString: string | undefined;

async function usage(): Promise<void> {
    const config: ILertConfig = { apiKey: "il1api123", baseURL: "https://api.ilert.com/api", timeoutMs: 10000 };
    const ilert = new ILert(config);
    new ILert();
    new ILert({ tenant: "acme", username: "ops", password: "s3cret" });
    new ILert({ apiKey: maybeString, baseURL: maybeString, timeoutMs: undefined });
    await ilert.event().create("key", "ALERT", "summary", { details: maybeString, incidentKey: maybeString, priority: undefined });

    const { data, status }: ILertResponse = await ilert.event().create(
        "il1api0460d849fcdc753d4f",
        ILert.EVENT_TYPES.ALERT,
        "Disk full on host-1",
        { incidentKey: "host-1/disk", details: "95% used", priority: "HIGH" }
    );
    console.log(status, data);
    await ilert.event().create("key", "RESOLVE", "Disk full on host-1", { incidentKey: "host-1/disk" });

    const eventType: ILertEventType = ILert.EVENT_TYPES.ACCEPT;
    const state: ILertAlertStates = ILert.ALERT_STATES.PENDING;
    await ilert.event().create("key", eventType, "summary");

    await ilert.user().current();

    await ilert.alert().get();
    await ilert.alert().get(state, 0, 25);
    await ilert.alert().count();
    await ilert.alert(45678).get();
    await ilert.alert("45678").notifications();
    await ilert.alert(45678).logEntries();
    await ilert.alert(45678).assign(7);
    await ilert.alert(45678).accept();
    await ilert.alert(45678).resolve();

    await ilert.incident().get();
    await ilert.incident(12345).get();
    await ilert.incident(12345).update({ summary: "Database slow" });
    await ilert.incident(12345).delete();

    await ilert.heartbeat("il1hbt0460d849fcdc753").ping();

    await ilert.call("get", null, "/alerts", { states: ["PENDING", "ACCEPTED"] });

    // @ts-expect-error the alert list has no resolve()
    await ilert.alert().resolve();
    // @ts-expect-error unknown event type
    await ilert.event().create("key", "OPEN", "summary");
    // @ts-expect-error unknown alert state
    await ilert.alert().get("OPEN");
}

void usage;
