import { detectImages, findClosestIndex } from "../detector/index.js";
import { settings } from "../../shared/state.js";

const WHEEL_IDLE_MS = 160;
const WHEEL_THRESHOLD_PX = 24;

let state = null;
let closingRoot = null;

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

const getFilename = (src) => {
  try {
    const url = new URL(src, location.href);
    const parts = url.pathname.split("/");
    return decodeURIComponent(parts[parts.length - 1]) || "";
  } catch {
    return "";
  }
};

const updateDisplay = () => {
  const { root, images, currentIndex } = state;
  const reverseDir = settings.reverseDir;

  const strip = root.querySelector(".isv-strip");
  const indicator = root.querySelector(".isv-indicator");
  const meta = root.querySelector(".isv-meta");
  const prevBtn = root.querySelector(".isv-btn-prev");
  const nextBtn = root.querySelector(".isv-btn-next");
  const active = document.activeElement;

  strip.children[currentIndex].removeAttribute("aria-hidden");

  const firstNearby = Math.max(0, currentIndex - 1);
  const lastNearby = Math.min(images.length - 1, currentIndex + 1);
  for (let index = firstNearby; index <= lastNearby; index++) {
    const img = strip.children[index].firstElementChild;
    if (!img.hasAttribute("src")) img.src = images[index].src;
  }

  // flex-direction で視覚的な並び順を制御
  // RTL (row-reverse): slide0が右端、slideKはK*100vw左 → translateX(+K*100vw)で表示
  // LTR (row):         slide0が左端、slideKはK*100vw右 → translateX(-K*100vw)で表示
  strip.style.flexDirection = reverseDir ? "row" : "row-reverse";

  if (reverseDir) {
    strip.style.transform = `translateX(${-currentIndex * 100}vw)`;
    prevBtn.disabled = currentIndex <= 0;
    nextBtn.disabled = currentIndex >= images.length - 1;
  } else {
    strip.style.transform = `translateX(${currentIndex * 100}vw)`;
    prevBtn.disabled = currentIndex >= images.length - 1;
    nextBtn.disabled = currentIndex <= 0;
  }
  prevBtn.setAttribute("aria-label", reverseDir ? "前の画像" : "次の画像");
  nextBtn.setAttribute("aria-label", reverseDir ? "次の画像" : "前の画像");
  if (active?.disabled && root.contains(active)) root.focus({ preventScroll: true });
  const position = `${currentIndex + 1} / ${images.length}`;
  if (indicator.textContent !== position) indicator.textContent = position;

  // ALT / ファイル名メタ表示
  const img = images[currentIndex];
  const parts = [];
  if (settings.showAlt && img?.element?.alt) parts.push(img.element.alt);
  if (settings.showFilename) {
    const fname = getFilename(img?.src ?? "");
    if (fname) parts.push(fname);
  }
  if (parts.length) {
    meta.textContent = parts.join("  /  ");
    meta.style.setProperty("display", "block", "important");
  } else {
    meta.style.setProperty("display", "none", "important");
  }
};

const navigate = (delta) => {
  if (!state) return;
  const nextIndex = clamp(
    state.currentIndex + delta,
    0,
    state.images.length - 1,
  );
  if (nextIndex === state.currentIndex) return;
  state.root.querySelector(".isv-strip").children[state.currentIndex]
    .setAttribute("aria-hidden", "true");
  state.currentIndex = nextIndex;
  updateDisplay();
};

const onKeydown = (e) => {
  if (!state || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  switch (e.key) {
    case "Tab": {
      const { root } = state;
      const buttons = root.querySelectorAll("button:not(:disabled)");
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const active = document.activeElement;
      if (active === (e.shiftKey ? first : last) || active === root || !root.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
      }
      break;
    }
    case "ArrowLeft":
      e.preventDefault();
      navigate(settings.reverseDir ? -1 : 1);
      break;
    case "ArrowRight":
      e.preventDefault();
      navigate(settings.reverseDir ? 1 : -1);
      break;
    case " ":
      if (state.root.contains(e.target) && e.target instanceof HTMLButtonElement) break;
      e.preventDefault();
      navigate(1); // Space は常に「次へ」 (navigate+1)
      break;
    case "Home":
      e.preventDefault();
      navigate(-state.currentIndex);
      break;
    case "End":
      e.preventDefault();
      navigate(state.images.length - 1 - state.currentIndex);
      break;
    case "Escape":
      e.preventDefault();
      closeViewer();
      break;
    default:
      return;
  }
  e.stopPropagation();
};

// マウスホイールによるページスクロール抑制 + 画像ナビゲーション
// deltaY > 0（下転がし）= 前へ、deltaY < 0（上転がし）= 次へ（デフォルト挙動）
// reverseDir が ON の場合は逆転
const onWheel = (e) => {
  if (!state || e.ctrlKey) return;
  e.preventDefault();
  e.stopPropagation();

  const pixelMode = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL;
  if (e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

  let delta = e.deltaY;
  if (pixelMode) {
    const wheel = state.wheel;
    const now = performance.now();
    if (now - wheel.lastEvent >= WHEEL_IDLE_MS) {
      wheel.delta = 0;
      wheel.advanced = false;
    }
    wheel.lastEvent = now;
    if (wheel.advanced) return;
    wheel.delta += delta;
    if (Math.abs(wheel.delta) < WHEEL_THRESHOLD_PX) return;
    wheel.advanced = true;
    delta = wheel.delta;
  }
  const goNext = delta < 0;
  if (settings.reverseDir) {
    navigate(goNext ? -1 : 1);
  } else {
    navigate(goNext ? 1 : -1);
  }
};

const buildRoot = (images) => {
  const root = document.createElement("div");
  root.id = "isv-root";
  root.tabIndex = -1;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "画像ビューア");

  const strip = document.createElement("div");
  strip.className = "isv-strip";

  // DOM順は常に正順 [img0, img1, ..., imgN-1]。
  // flex-direction: row-reverse/row で視覚的な並びを制御。
  images.forEach(({ element, href }) => {
    const slide = document.createElement("div");
    slide.className = "isv-slide";
    slide.setAttribute("aria-hidden", "true");
    const img = document.createElement("img");
    img.alt = element.alt || "";
    img.className = "isv-img";
    img.draggable = false;

    if (href) {
      img.classList.add("isv-img--link");
      img.addEventListener("click", (e) => {
        e.stopPropagation();
        window.open(href, "_blank", "noopener,noreferrer");
      });
    }

    slide.appendChild(img);
    strip.appendChild(slide);
  });

  const indicator = document.createElement("div");
  indicator.className = "isv-indicator";
  indicator.setAttribute("role", "status");

  const meta = document.createElement("div");
  meta.className = "isv-meta";
  meta.style.setProperty("display", "none", "important");

  const closeBtn = document.createElement("button");
  closeBtn.className = "isv-btn-close";
  closeBtn.setAttribute("aria-label", "ビューアを閉じる");
  closeBtn.textContent = "✕";
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeViewer();
  });

  const prevBtn = document.createElement("button");
  prevBtn.className = "isv-btn-nav isv-btn-prev";
  prevBtn.setAttribute("aria-label", "前の画像");
  prevBtn.textContent = "‹";
  prevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    navigate(settings.reverseDir ? -1 : 1);
  });

  const nextBtn = document.createElement("button");
  nextBtn.className = "isv-btn-nav isv-btn-next";
  nextBtn.setAttribute("aria-label", "次の画像");
  nextBtn.textContent = "›";
  nextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    navigate(settings.reverseDir ? 1 : -1);
  });

  root.append(strip, indicator, meta, closeBtn, prevBtn, nextBtn);
  root.addEventListener("click", (e) => {
    if (e.target === root) closeViewer();
  });

  return root;
};

export const openViewer = () => {
  if (state) return true;

  const images = detectImages();
  if (!images.length) return false;

  const savedScroll = { left: window.scrollX, top: window.scrollY, behavior: "instant" };
  const previousFocus = document.activeElement;
  const startIndex = findClosestIndex(images);

  const root = buildRoot(images);
  closingRoot?.remove();
  closingRoot = null;
  document.body.appendChild(root);

  state = {
    images,
    currentIndex: startIndex,
    savedScroll,
    previousFocus,
    root,
    wheel: { lastEvent: -Infinity, delta: 0, advanced: false },
  };

  // reflow を挿んでからクラスを付与（CSS transition 用）
  onReverseDirChanged();
  root.classList.add("isv-active");
  root.focus({ preventScroll: true });

  document.addEventListener("keydown", onKeydown, true);
  // passive: false にしないと preventDefault() が効かない
  document.addEventListener("wheel", onWheel, { capture: true, passive: false });
  return true;
};

export const closeViewer = () => {
  if (!state) return;

  const { root, savedScroll, previousFocus } = state;
  state = null;

  document.removeEventListener("keydown", onKeydown, true);
  document.removeEventListener("wheel", onWheel, true);
  root.classList.remove("isv-active");
  root.inert = true;
  closingRoot = root;
  window.scrollTo(savedScroll);
  if (previousFocus?.isConnected) previousFocus.focus?.({ preventScroll: true });

  // フェードアウト後に要素を削除
  setTimeout(() => {
    root.remove();
    if (closingRoot === root) closingRoot = null;
  }, 200);
};

export const isViewerOpen = () => !!state;

// トグル変更時：flex-direction + transform を同期的に切り替え
export const onReverseDirChanged = () => {
  if (!state) return;
  const strip = state.root.querySelector(".isv-strip");

  // CSS の transition: ... !important を確実に上書きする
  strip.style.setProperty("transition", "none", "important");
  updateDisplay(); // flex-direction + transform を同一フレームで更新
  strip.getBoundingClientRect(); // reflow で描画を確定
  strip.style.removeProperty("transition"); // CSS の transition に戻す
};

// showAlt / showFilename 変更時：メタ表示を即時更新
export const onMetaSettingChanged = () => {
  if (!state) return;
  updateDisplay();
};
