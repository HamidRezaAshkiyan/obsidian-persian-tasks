import type { TaskPriority } from "../types";
import { applyTooltip } from "../utils/ui";

export type TaskCheckboxOptions = {
  checked: boolean;
  label: string;
  priority?: TaskPriority;
  priorityLabel?: string;
  statusSymbol?: string;
  onChange: (input: HTMLInputElement) => void;
};

const SVG_NS = "http://www.w3.org/2000/svg";

function createCheckmarkSvg(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "pt-check__mark");
  svg.setAttribute("viewBox", "0 0 12 12");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M2.6 6.2L5 8.6L9.5 3.6");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.75");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

/**
 * Reusable circular checkbox built on a semantic native `<input type="checkbox">`
 * to preserve keyboard interaction, focus management, and screen-reader support
 * while integrating priority colors directly into the checkbox border.
 */
export function createTaskCheckbox(
  parent: HTMLElement,
  opts: TaskCheckboxOptions,
): { wrapper: HTMLLabelElement; input: HTMLInputElement } {
  const classes = ["pt-check"];
  if (opts.priority) classes.push(`pt-check--priority-${opts.priority}`);

  const wrapper = parent.createEl("label", {
    cls: classes.join(" "),
  });
  if (opts.priority) {
    wrapper.setAttribute("data-priority", opts.priority);
  }
  if (opts.statusSymbol) {
    wrapper.setAttribute("data-status", opts.statusSymbol);
  }

  const input = wrapper.createEl("input", {
    cls: "pt-check__input",
    attr: {
      type: "checkbox",
      "aria-label": opts.label,
    },
  });
  if (opts.statusSymbol) {
    input.setAttribute("data-status", opts.statusSymbol);
  }
  if (opts.priorityLabel) {
    input.setAttribute("aria-description", opts.priorityLabel);
    applyTooltip(wrapper, opts.priorityLabel);
    applyTooltip(input, opts.priorityLabel);
  }
  input.checked = opts.checked;
  input.addEventListener("change", () => opts.onChange(input));

  const visual = wrapper.createSpan({
    cls: "pt-check__box",
    attr: { "aria-hidden": "true" },
  });
  visual.append(createCheckmarkSvg(visual.ownerDocument));

  return { wrapper, input };
}
