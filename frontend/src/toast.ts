export type ToastVariant = "warning" | "info";

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  duration?: number;
}

type ToastState = "open" | "closing" | "closed";

const DEFAULT_DURATION = 2000;
const EXIT_FALLBACK_MS = 350;

let toastRoot: HTMLDivElement | null = null;
let toastCard: HTMLDivElement | null = null;
let messageEl: HTMLParagraphElement | null = null;
let progressEl: HTMLSpanElement | null = null;

let toastState: ToastState = "closed";
let dismissTimer = 0;
let exitFallbackTimer = 0;

function clearToastTimers(): void {
  if (dismissTimer !== 0) {
    window.clearTimeout(dismissTimer);
    dismissTimer = 0;
  }

  if (exitFallbackTimer !== 0) {
    window.clearTimeout(exitFallbackTimer);
    exitFallbackTimer = 0;
  }
}

function setToastState(state: ToastState): void {
  toastState = state;

  if (!toastRoot) {
    return;
  }

  toastRoot.dataset.state = state;
  toastRoot.setAttribute("aria-hidden", state === "closed" ? "true" : "false");
}

function handleCardTransitionEnd(event: TransitionEvent): void {
  if (event.target !== toastCard || toastState !== "closing") {
    return;
  }

  if (event.propertyName !== "opacity" && event.propertyName !== "transform") {
    return;
  }

  finishDismiss();
}

function ensureToast(): HTMLDivElement {
  if (toastRoot) {
    return toastRoot;
  }

  const root = document.createElement("div");
  root.className = "site-toast";
  root.dataset.state = "closed";
  root.dataset.variant = "warning";
  root.setAttribute("role", "status");
  root.setAttribute("aria-live", "polite");
  root.setAttribute("aria-atomic", "true");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
    <div class="site-toast-card">
      <span class="site-toast-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5 21.5 20H2.5L12 3.5Z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <path
            d="M12 9v4.5"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
          <circle cx="12" cy="16.8" r="1" fill="currentColor" />
        </svg>
      </span>
      <p class="site-toast-message"></p>
      <span class="site-toast-progress" aria-hidden="true"></span>
    </div>
  `;
  document.body.append(root);

  const card = root.querySelector<HTMLDivElement>(".site-toast-card");
  const message = root.querySelector<HTMLParagraphElement>(".site-toast-message");
  const progress = root.querySelector<HTMLSpanElement>(".site-toast-progress");

  if (!card || !message || !progress) {
    throw new Error("Unable to create toast notification");
  }

  toastRoot = root;
  toastCard = card;
  messageEl = message;
  progressEl = progress;
  card.addEventListener("transitionend", handleCardTransitionEnd);

  return root;
}

function restartProgress(): void {
  if (!progressEl) {
    return;
  }

  progressEl.classList.remove("is-running");
  // Restart the CSS animation from scaleX(1).
  void progressEl.offsetWidth;
  progressEl.classList.add("is-running");
}

function finishDismiss(): void {
  clearToastTimers();
  setToastState("closed");
  progressEl?.classList.remove("is-running");
}

export function showToast({
  message,
  variant = "warning",
  duration = DEFAULT_DURATION,
}: ToastOptions): void {
  const root = ensureToast();
  const safeDuration =
    Number.isFinite(duration) && duration > 0 ? duration : DEFAULT_DURATION;

  clearToastTimers();

  root.dataset.variant = variant;
  root.style.setProperty("--toast-duration", `${safeDuration}ms`);

  if (toastState === "closed") {
    // Commit the closed styles before transitioning back in.
    void root.offsetWidth;
  }

  setToastState("open");
  messageEl!.textContent = message;
  restartProgress();

  dismissTimer = window.setTimeout(() => {
    dismissTimer = 0;
    dismissToast();
  }, safeDuration);
}

export function dismissToast(): void {
  if (!toastRoot) {
    return;
  }

  clearToastTimers();

  if (toastState === "closed") {
    return;
  }

  setToastState("closing");

  exitFallbackTimer = window.setTimeout(() => {
    exitFallbackTimer = 0;
    finishDismiss();
  }, EXIT_FALLBACK_MS);
}

window.addEventListener("pagehide", clearToastTimers);
