import { TERMS } from "./config/terms";
import { renderPortal } from "./portal";
import { initQuizControls, startTerm, stopTerm } from "./quiz";
import { onRouteChange, type Route } from "./router";

const DEV_PREFIX = import.meta.env.DEV ? "[DEV] " : "";

function applyRoute(route: Route): void {
    const navMenu = document.getElementById("nav-menu");
    const portalContainer = document.getElementById("portal-container");
    const termContainer = document.getElementById("term-container");

    if (!navMenu || !portalContainer || !termContainer) return;

    if (route.view === "portal") {
        stopTerm();
        document.body.classList.add("is-portal");
        navMenu.classList.add("hidden");
        termContainer.classList.add("hidden");
        portalContainer.classList.remove("hidden");
        document.title = `${DEV_PREFIX}情報英語 単語クイズ`;
        renderPortal(portalContainer);
        return;
    }

    const term = TERMS[route.termId];
    document.body.classList.remove("is-portal");
    portalContainer.classList.add("hidden");
    navMenu.classList.remove("hidden");
    termContainer.classList.remove("hidden");
    document.title = `${DEV_PREFIX}${term.title}`;
    void startTerm(term);
}

initQuizControls();
onRouteChange(applyRoute);
