import { TERM_LIST } from "./config/terms";

function createArrowIcon(): SVGSVGElement {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "square");
    svg.setAttribute("stroke-linejoin", "miter");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M9 6l6 6-6 6");
    svg.appendChild(path);

    return svg;
}

export function renderPortal(container: HTMLElement): void {
    container.innerHTML = "";

    const heading = document.createElement("h1");
    heading.className = "portal-title";
    heading.textContent = "情報英語";

    const list = document.createElement("nav");
    list.className = "portal-links";
    list.setAttribute("aria-label", "学期選択");

    for (const term of TERM_LIST) {
        const link = document.createElement("a");
        link.href = `#/${term.id}`;
        link.className = "portal-link";

        const label = document.createElement("span");
        label.className = "portal-link-label";
        label.textContent = term.label;

        link.appendChild(label);
        link.appendChild(createArrowIcon());
        list.appendChild(link);
    }

    container.appendChild(heading);
    container.appendChild(list);
}
