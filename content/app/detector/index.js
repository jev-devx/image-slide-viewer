import { settings } from "../../shared/state.js";

const MIN_ASPECT = 0.5;
const MAX_ASPECT = 3.0;

/**
 * 画像の表示サイズを取得する。
 * lazy-loaded でビューポート外にある場合 getBoundingClientRect が 0 を返すことがあるため
 * offsetWidth/offsetHeight → naturalWidth/naturalHeight の順でフォールバックする。
 */
const getImageSize = (img) => {
  // 1. getBoundingClientRect（最も信頼性が高いが lazy 未ロードで 0 になる）
  const rect = img.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0)
    return { w: rect.width, h: rect.height, rect };

  // 2. offsetWidth/offsetHeight（CSS レイアウトサイズ。ビューポート外でも機能する）
  const ow = img.offsetWidth;
  const oh = img.offsetHeight;
  if (ow > 0 && oh > 0) {
    // rect の代わりに scrollY を加味した擬似 DOMRect を作る
    const top = img.getBoundingClientRect().top; // 0 の場合も top は推測可能
    return { w: ow, h: oh, rect: { width: ow, height: oh, top } };
  }

  // 3. naturalWidth/naturalHeight（画像が読み込み済みの場合のみ）
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (nw > 0 && nh > 0) {
    return { w: nw, h: nh, rect: { width: nw, height: nh, top: 0 } };
  }

  // 4. HTML width/height 属性
  const aw = parseInt(img.getAttribute("width"), 10);
  const ah = parseInt(img.getAttribute("height"), 10);
  if (aw > 0 && ah > 0) {
    return { w: aw, h: ah, rect: { width: aw, height: ah, top: 0 } };
  }

  return null;
};

/**
 * ページ上の対象画像を取得する。
 * @returns {Array<{src: string, element: HTMLImageElement, rect: DOMRect}>}
 */
export const detectImages = () => {
  const imgs = Array.from(document.querySelectorAll("img"));
  const result = [];

  for (const img of imgs) {
    // 非表示チェック
    const style = window.getComputedStyle(img);
    if (style.display === "none" || style.visibility === "hidden") continue;
    if (style.opacity === "0") continue;

    // src チェック（currentSrc → src → data-src / data-lazy-src フォールバック）
    const src = [
      img.currentSrc,
      img.src,
      img.dataset.src,
      img.dataset.lazySrc,
      img.dataset.original,
      img.getAttribute("data-lazy"),
    ].map((candidate) => candidate?.trim()).find(
      (candidate) => candidate && !/^(data|blob):/i.test(candidate),
    );
    if (!src) continue;

    // サイズチェック
    const size = getImageSize(img);
    if (!size) continue;
    const { w, h, rect } = size;
    if (w < settings.minSize || h < settings.minSize) continue;

    // アスペクト比チェック
    const aspect = w / h;
    if (aspect < MIN_ASPECT || aspect > MAX_ASPECT) continue;

    // 親 <a> タグの href を取得（クリックで開けるように）
    const anchor = img.closest("a");
    const href = anchor?.href || null;

    result.push({ src, element: img, rect, href });
  }

  return result;
};

/**
 * ビューポートに最も近い画像のインデックスを返す。
 * @param {Array<{rect: DOMRect}>} images
 * @returns {number}
 */
export const findClosestIndex = (images) => {
  if (!images.length) return 0;

  const vpCenter = window.scrollY + window.innerHeight / 2;
  let bestIdx = 0;
  let bestDist = Infinity;

  for (let i = 0; i < images.length; i++) {
    const { rect } = images[i];
    const imgCenter = window.scrollY + rect.top + rect.height / 2;
    const dist = Math.abs(vpCenter - imgCenter);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }

  return bestIdx;
};
