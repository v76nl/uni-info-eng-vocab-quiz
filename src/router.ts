import { TERMS, type TermId } from "./config/terms";

export type Route = { view: "portal" } | { view: "term"; termId: TermId };

export function parseRoute(hash: string): Route {
    const normalized = hash.replace(/^#/, "").replace(/\/+$/, "");
    const segment = normalized.replace(/^\/+/, "");

    if (segment in TERMS) {
        return { view: "term", termId: segment as TermId };
    }

    return { view: "portal" };
}

export function onRouteChange(handler: (route: Route) => void): () => void {
    const listener = (): void => {
        handler(parseRoute(window.location.hash));
    };

    window.addEventListener("hashchange", listener);
    listener();

    return () => {
        window.removeEventListener("hashchange", listener);
    };
}
