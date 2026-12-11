import "./style.css";

interface CheckboxDto {
  index: number;
  checked: boolean;
}

const API_BASE = "http://localhost:4000";
const PAGE_SIZE = 500;
const MAX_PAGE = 2000;
const WINDOW_RADIUS = 2;
const SKELETON_TILES = 50;

const board = document.querySelector<HTMLElement>("#board");
const authMessage = document.querySelector<HTMLElement>("#auth-message");

if (!board || !authMessage) {
  throw new Error('Required elements "#board" and "#auth-message" were not found.');
}

const boardEl = board;
const authMessageEl = authMessage;

const cache = new Map<number, CheckboxDto[]>();
const requestedPages = new Set<number>();
const pageBlocks = new Map<number, HTMLElement>();

let highestLoadedPage = 0;
let activePage = 1;
let pageHeight = 0;
let sentinelInView = false;
let sentinelObserved = false;

const sentinel = document.createElement("div");
sentinel.className = "sentinel";
sentinel.setAttribute("aria-hidden", "true");
boardEl.append(sentinel);

const pageObserver = new IntersectionObserver(
  (entries) => {
    let bestPage = 0;
    let bestTop = Number.POSITIVE_INFINITY;

    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue;
      }

      const element = entry.target as HTMLElement;
      const page = Number(element.dataset.page);

      if (!Number.isInteger(page)) {
        continue;
      }

      const top = Math.abs(entry.boundingClientRect.top);
      if (top < bestTop) {
        bestTop = top;
        bestPage = page;
      }
    }

    if (bestPage > 0 && bestPage !== activePage) {
      activePage = bestPage;
      updateWindow();
    }
  },
  { threshold: 0 },
);

const sentinelObserver = new IntersectionObserver(
  (entries) => {
    const entry = entries[0];

    if (!entry) {
      return;
    }

    sentinelInView = entry.isIntersecting;

    if (sentinelInView) {
      maybeLoadNext();
    }
  },
  { rootMargin: "300px 0px" },
);

boardEl.addEventListener("click", (event) => {
  const target = event.target;

  if (!(target instanceof Element)) {
    return;
  }

  const tile = target.closest<HTMLButtonElement>(".tile");

  if (!tile || !boardEl.contains(tile)) {
    return;
  }

  const rawIndex = tile.dataset.index;

  if (rawIndex === undefined) {
    return;
  }

  const index = Number(rawIndex);

  if (!Number.isInteger(index)) {
    return;
  }

  const nextChecked = tile.getAttribute("aria-pressed") !== "true";
  applyCheckboxUpdate(index, nextChecked);
  void persistCheckbox(index, nextChecked);
});

let resizeFrame = 0;
window.addEventListener("resize", () => {
  if (resizeFrame !== 0) {
    cancelAnimationFrame(resizeFrame);
  }

  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0;
    measurePageHeight();
  });
});

void loadPage(1);

function createTile(dto: CheckboxDto): HTMLButtonElement {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "tile";
  tile.dataset.index = String(dto.index);
  tile.setAttribute("aria-label", `Checkbox ${dto.index + 1}`);
  tile.setAttribute("aria-pressed", "false");
  setTileChecked(tile, dto.checked, false);
  return tile;
}

function createPageBlock(page: number): HTMLElement {
  const block = document.createElement("div");
  block.className = "page-block";
  block.dataset.page = String(page);
  block.dataset.rendered = "false";
  block.setAttribute("role", "group");
  block.setAttribute("aria-label", `Checkboxes page ${page}`);

  if (pageHeight > 0) {
    block.style.height = `${pageHeight}px`;
  }

  boardEl.insertBefore(block, sentinel);
  pageBlocks.set(page, block);
  pageObserver.observe(block);
  return block;
}

function createSkeletonBlock(page: number): HTMLElement {
  const block = document.createElement("div");
  block.className = "page-block page-loading";
  block.dataset.page = String(page);
  block.setAttribute("aria-busy", "true");
  block.style.height = pageHeight > 0 ? `${pageHeight}px` : "12rem";

  const grid = document.createElement("div");
  grid.className = "board-grid";
  grid.setAttribute("aria-hidden", "true");

  for (let i = 0; i < SKELETON_TILES; i += 1) {
    const skeleton = document.createElement("div");
    skeleton.className = "skeleton-tile";
    grid.append(skeleton);
  }

  block.append(grid);
  boardEl.insertBefore(block, sentinel);
  return block;
}

function renderPage(page: number): void {
  const block = pageBlocks.get(page);

  if (!block || block.dataset.rendered === "true") {
    return;
  }

  const pageData = cache.get(page);

  if (!pageData) {
    return;
  }

  const grid = document.createElement("div");
  grid.className = "board-grid";

  const fragment = document.createDocumentFragment();

  for (const dto of pageData) {
    fragment.append(createTile(dto));
  }

  grid.append(fragment);
  block.replaceChildren(grid);
  block.dataset.rendered = "true";
  block.style.height = "";
  block.style.minHeight = pageHeight > 0 ? `${pageHeight}px` : "";
}

function unrenderPage(page: number): void {
  const block = pageBlocks.get(page);

  if (!block || block.dataset.rendered !== "true") {
    return;
  }

  block.replaceChildren();
  block.dataset.rendered = "false";
  block.style.minHeight = "";
  block.style.height = pageHeight > 0 ? `${pageHeight}px` : "0px";
}

function updateWindow(): void {
  const start = Math.max(1, activePage - WINDOW_RADIUS);
  const end = Math.min(highestLoadedPage, activePage + WINDOW_RADIUS);

  for (const page of pageBlocks.keys()) {
    if (page >= start && page <= end) {
      renderPage(page);
    } else {
      unrenderPage(page);
    }
  }

  if (pageHeight === 0) {
    measurePageHeight();
  }
}

function measurePageHeight(): void {
  let sample: HTMLElement | null = null;

  for (const block of pageBlocks.values()) {
    if (block.dataset.rendered === "true") {
      sample = block;
      break;
    }
  }

  if (!sample) {
    return;
  }

  for (const block of pageBlocks.values()) {
    if (block.dataset.rendered === "true") {
      block.style.minHeight = "";
    }
  }

  const height = sample.offsetHeight;

  if (height <= 0) {
    return;
  }

  pageHeight = height;

  for (const block of pageBlocks.values()) {
    if (block.dataset.rendered === "true") {
      block.style.minHeight = `${pageHeight}px`;
    } else {
      block.style.height = `${pageHeight}px`;
    }
  }
}

async function loadPage(page: number): Promise<void> {
  if (page < 1 || page > MAX_PAGE || requestedPages.has(page) || cache.has(page)) {
    return;
  }

  requestedPages.add(page);
  const loadingBlock = createSkeletonBlock(page);
  let loaded = false;

  try {
    const data = await fetchPage(page);
    cache.set(page, data);
    highestLoadedPage = Math.max(highestLoadedPage, page);
    loadingBlock.remove();
    createPageBlock(page);
    updateWindow();
    loaded = true;
  } catch {
    showLoadError(loadingBlock, page);
  } finally {
    requestedPages.delete(page);

    if (loaded) {
      ensureSentinelObserved();
      maybeLoadNext();
    }
  }
}

function maybeLoadNext(): void {
  if (!sentinelInView) {
    return;
  }

  const nextPage = highestLoadedPage + 1;

  if (nextPage > MAX_PAGE) {
    return;
  }

  void loadPage(nextPage);
}

function ensureSentinelObserved(): void {
  if (sentinelObserved) {
    return;
  }

  sentinelObserved = true;
  sentinelObserver.observe(sentinel);
}

function showLoadError(block: HTMLElement, page: number): void {
  block.classList.remove("page-loading");
  block.classList.add("page-error");
  block.removeAttribute("aria-busy");
  block.replaceChildren();

  const wrapper = document.createElement("div");
  wrapper.className = "load-error";

  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "retry-button";
  retry.textContent = "Failed to load. Retry";
  retry.addEventListener("click", () => {
    block.remove();
    void loadPage(page);
  });

  wrapper.append(retry);
  block.append(wrapper);
}

async function fetchPage(page: number): Promise<CheckboxDto[]> {
  const response = await fetch(`${API_BASE}/api/checkboxes?page=${page}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Unable to load page ${page}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid checkbox response");
  }

  return data as CheckboxDto[];
}

async function persistCheckbox(index: number, checked: boolean): Promise<void> {
  const action = checked ? "check" : "uncheck";

  try {
    const response = await fetch(`${API_BASE}/api/checkboxes/${action}`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ index }),
    });

    if (!response.ok) {
      applyCheckboxUpdate(index, !checked);

      if (response.status === 401) {
        showLoginMessage();
      }

      return;
    }

    hideLoginMessage();
  } catch {
    applyCheckboxUpdate(index, !checked);
  }
}

function applyCheckboxUpdate(index: number, checked: boolean): void {
  const page = Math.floor(index / PAGE_SIZE) + 1;
  const pageData = cache.get(page);
  const dto = pageData?.[index - (page - 1) * PAGE_SIZE];

  if (dto) {
    dto.checked = checked;
  }

  const tile = pageBlocks
    .get(page)
    ?.querySelector<HTMLButtonElement>(`.tile[data-index="${index}"]`);

  if (tile) {
    setTileChecked(tile, checked, true);
  }
}

function setTileChecked(
  tile: HTMLButtonElement,
  checked: boolean,
  animate: boolean,
): void {
  const current = tile.getAttribute("aria-pressed") === "true";

  if (current === checked) {
    return;
  }

  tile.setAttribute("aria-pressed", checked ? "true" : "false");

  if (!animate) {
    return;
  }

  tile.classList.remove("animate-check", "animate-uncheck");
  void tile.offsetWidth;

  const className = checked ? "animate-check" : "animate-uncheck";
  tile.classList.add(className);
  tile.addEventListener(
    "animationend",
    () => {
      tile.classList.remove(className);
    },
    { once: true },
  );
}

function showLoginMessage(): void {
  authMessageEl.hidden = false;
}

function hideLoginMessage(): void {
  authMessageEl.hidden = true;
}
