import type { Can } from "./cans";

export type { Can };

export const readCans = (root: ParentNode): Can[] =>
  JSON.parse(root.querySelector("[data-cans]")!.textContent!);

const ordinal = (n: number) =>
  n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;

export const placeLine = (can: Can, total: number) =>
  can.tier
    ? `${ordinal(can.place!)} in ${can.tier} tier, #${can.rank} of ${total}`
    : "Not ranked yet";

const statusWords = {
  retired: "Gone",
  limited: "Limited",
  event: "Event only",
};

export const statusLine = (can: Can) =>
  [can.status && statusWords[can.status], can.with && `with ${can.with}`]
    .filter(Boolean)
    .join(", ");

export const inkHex = (ink: Can["ink"]) =>
  ink === "charcoal" ? "#292824" : "#f2f0e9";

export const prefersStill = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

// hover and keyboard focus both preview a can
export function onPreview(
  root: HTMLElement,
  enter: (id: string, via: "pointer" | "focus") => void,
  leave: () => void,
) {
  const find = (target: EventTarget | null) =>
    (target as Element | null)?.closest<HTMLElement>("[data-can]");
  root.addEventListener("pointerover", (event) => {
    const can = find(event.target);
    if (can) enter(can.dataset.can!, "pointer");
  });
  root.addEventListener("pointerout", (event) => {
    const from = find(event.target);
    const to = find(event.relatedTarget);
    if (from && !to) leave();
  });
  root.addEventListener("focusin", (event) => {
    const can = find(event.target);
    if (can) enter(can.dataset.can!, "focus");
  });
  root.addEventListener("focusout", (event) => {
    if (!find(event.relatedTarget)) leave();
  });
}
