#!/usr/bin/env python3
"""
Precision alpha-matted extraction of the 4 reference Piece Sets
(classic, merida, modern, staunton) from the studio renders.
Preserves exact 3D sculpted forms, woodgrain/satin finishes, specular gloss,
and felt bases with zero gray halo on dark or light board squares.
"""
import os
import cv2
import numpy as np

SRC_DIR = "/home/antigravity/upload/3216a7e4-c9ce-4987-a5d7-8f6d47a02b12"
OUT_BASE = "/home/antigravity/Johnee-cpu/Sah/client/public/assets/blender/pieces"
DEBUG_SHEET = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/815eb826-a067-4cc7-8c58-b5edb285a9cb/scratch/extracted_pieces_sheet.png"

PIECE_ORDER = ["wk", "wq", "wr", "wb", "wn", "wp", "bk", "bq", "br", "bb", "bn", "bp"]
SETS = ["staunton", "classic", "merida", "modern"]


def find_piece_spans(bgr: np.ndarray):
    f_bgr = bgr.astype(np.float32)
    h, w, _ = f_bgr.shape
    # 2-anchor cyclorama studio backdrop model (top strip y=200..230 & floor strip y=565..595)
    top_row = np.median(f_bgr[200:230, :, :], axis=0)   # (W, 3)
    bot_row = np.median(f_bgr[565:595, :, :], axis=0)   # (W, 3)
    edge_y = np.median(np.concatenate([f_bgr[:, :35, :], f_bgr[:, -35:, :]], axis=1), axis=1)  # (H, 3)
    e_top = np.median(edge_y[200:230], axis=0)
    e_bot = np.median(edge_y[565:595], axis=0)
    denom = float(np.linalg.norm(e_bot - e_top)) + 1e-6
    t = np.clip(np.dot(edge_y - e_top, e_bot - e_top) / (denom * denom), 0.0, 1.0)
    bg = top_row[None, :, :] * (1.0 - t[:, None, None]) + bot_row[None, :, :] * t[:, None, None]

    diff = np.linalg.norm(f_bgr - bg, axis=2)
    col_e = np.percentile(diff[400:475, :], 85, axis=0)

    for thr in [18.0, 22.0, 26.0, 30.0, 15.0, 35.0, 40.0]:
        active = col_e > thr
        spans = []
        in_s = False
        s = 0
        for x in range(w):
            if active[x] and not in_s:
                s = x
                in_s = True
            elif not active[x] and in_s:
                if x - s >= 22:
                    spans.append((s, x))
                in_s = False
        if in_s and w - s >= 22:
            spans.append((s, w))
        if len(spans) == 12:
            return spans, bg

    raise RuntimeError(f"Expected 12 piece spans, found {len(spans)}: {spans}")


def segment_piece(crop_bgr: np.ndarray, crop_bg: np.ndarray, is_white: bool):
    ch, cw, _ = crop_bgr.shape
    f_bgr = crop_bgr.astype(np.float32)
    f_bg = crop_bg.astype(np.float32)

    # Color distance from clean studio backdrop
    diff = np.linalg.norm(f_bgr - f_bg, axis=2)
    # Warmth/chroma (B, G, R in OpenCV): white ivory/wood has R > B, studio gray has R ~= B
    warmth = f_bgr[:, :, 2] - f_bgr[:, :, 0]
    bg_warmth = f_bg[:, :, 2] - f_bg[:, :, 0]
    d_warmth = warmth - bg_warmth
    # Luminance difference (negative means darker than background)
    lum = 0.114 * f_bgr[:, :, 0] + 0.587 * f_bgr[:, :, 1] + 0.299 * f_bgr[:, :, 2]
    bg_lum = 0.114 * f_bg[:, :, 0] + 0.587 * f_bg[:, :, 1] + 0.299 * f_bg[:, :, 2]
    d_lum = lum - bg_lum

    # Detect the studio floor baseline (where the dark felt base rim sits, around the bottom of the piece)
    # Build initial GrabCut trimap
    gc_mask = np.full((ch, cw), cv2.GC_PR_BGD, dtype=np.uint8)

    # Definite background: outer margins (top, left, right, very bottom)
    gc_mask[:14, :] = cv2.GC_BGD
    gc_mask[-14:, :] = cv2.GC_BGD
    gc_mask[:, :5] = cv2.GC_BGD
    gc_mask[:, -5:] = cv2.GC_BGD

    if is_white:
        # White pieces: strongly warm compared to neutral gray background, OR clearly brighter/darker inside silhouette
        fg_score = diff + np.clip(d_warmth, 0, 60) * 1.45
        # Exclude neutral gray floor shadow (low warmth, moderately darker than floor)
        is_shadow = (d_warmth < 7.5) & (d_lum < -1.0) & (d_lum > -62.0) & (diff < 68.0)
        sure_fg = (fg_score > 36.0) & (~is_shadow)
        prob_fg = (fg_score > 17.0) & (~is_shadow)
        sure_bg = (fg_score < 9.0) | (is_shadow & (d_lum > -48.0))
    else:
        # Black pieces: dramatically darker than light gray background
        sure_fg = d_lum < -65.0
        prob_fg = (d_lum < -28.0) | (diff > 32.0)
        sure_bg = (diff < 11.0) & (d_lum > -16.0)

    gc_mask[sure_bg] = cv2.GC_BGD
    gc_mask[prob_fg] = cv2.GC_PR_FGD
    gc_mask[sure_fg] = cv2.GC_FGD

    # Keep outer border guaranteed background
    gc_mask[:10, :] = cv2.GC_BGD
    gc_mask[-10:, :] = cv2.GC_BGD
    gc_mask[:, :3] = cv2.GC_BGD
    gc_mask[:, -3:] = cv2.GC_BGD

    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)
    cv2.grabCut(crop_bgr, gc_mask, None, bgdModel, fgdModel, 5, cv2.GC_INIT_WITH_MASK)

    bin_mask = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

    # Remove any thin shadow wisps or 1-3px neighbor slivers via morphological opening
    open_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    opened = cv2.morphologyEx(bin_mask, cv2.MORPH_OPEN, open_k, iterations=1)
    # Keep only the largest connected component
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(opened, connectivity=8)
    if num_labels > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        bin_mask = np.where(labels == largest, 255, 0).astype(np.uint8)
        # Restore thin finials (e.g. crown tips) that were still directly attached to the largest component
        bin_mask = cv2.bitwise_and(
            cv2.dilate(bin_mask, open_k, iterations=1),
            np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8),
        )
        # Re-filter largest component after restore
        nl2, lb2, st2, _ = cv2.connectedComponentsWithStats(bin_mask, connectivity=8)
        if nl2 > 1:
            l2 = 1 + int(np.argmax(st2[1:, cv2.CC_STAT_AREA]))
            bin_mask = np.where(lb2 == l2, 255, 0).astype(np.uint8)

    # Fill any tiny interior holes inside the piece silhouette
    inv = cv2.bitwise_not(bin_mask)
    flood = inv.copy()
    ff_mask = np.zeros((ch + 2, cw + 2), np.uint8)
    cv2.floodFill(flood, ff_mask, (0, 0), 0)
    bin_mask = cv2.bitwise_or(bin_mask, flood)

    # Slight 0.6px erosion + Gaussian smooth for crisp anti-aliased edge with zero gray background fringe
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(bin_mask, kernel, iterations=1)
    # Blend original and eroded to shave ~0.5px of studio gray halo, then anti-alias
    soft_alpha = cv2.GaussianBlur(
        (0.55 * bin_mask.astype(np.float32) + 0.45 * eroded.astype(np.float32)),
        (3, 3),
        0.65,
    )
    # Push interior to solid 255 and exterior to clean 0 while keeping smooth 1-2px edge AA
    alpha = np.clip((soft_alpha - 28.0) * (255.0 / (225.0 - 28.0)), 0, 255).astype(np.uint8)

    # Subtle edge color decontamination (unmix studio gray from semi-transparent edge pixels)
    out_bgr = f_bgr.copy()
    edge = (alpha > 0) & (alpha < 245)
    if np.any(edge):
        a = np.clip(alpha[edge].astype(np.float32) / 255.0, 0.25, 1.0)[:, None]
        # Remove subtle background spill from partial-alpha pixels
        defringed = (f_bgr[edge] - f_bg[edge] * (1.0 - a) * 0.65) / (1.0 - (1.0 - a) * 0.65)
        out_bgr[edge] = np.clip(defringed, 0, 255)

    # Gentle studio gloss/volume enhancement (subtle S-curve + crisp micro-contrast)
    lab = cv2.cvtColor(np.clip(out_bgr, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[:, :, 0]
    # Subtle contrast boost preserving specular peaks
    L_norm = L / 255.0
    if is_white:
        L_boost = np.clip((L_norm - 0.5) * 1.06 + 0.515, 0.0, 1.0) * 255.0
    else:
        L_boost = np.clip((L_norm - 0.35) * 1.08 + 0.35, 0.0, 1.0) * 255.0
    lab[:, :, 0] = L_boost
    enhanced_bgr = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)

    rgba = cv2.cvtColor(enhanced_bgr, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = alpha
    return rgba


def frame_piece(rgba: np.ndarray, piece_type: str, king_height: float):
    """Place piece plushly centered on a 256x256 transparent canvas, aligned on its turned base centroid."""
    ys, xs = np.where(rgba[:, :, 3] > 20)
    if len(ys) == 0:
        return np.zeros((256, 256, 4), dtype=np.uint8)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    tight = rgba[y0:y1, x0:x1]
    th, tw = tight.shape[:2]

    # Compute the horizontal midpoint of the circular base (bottom 22% of piece height)
    base_y0 = max(0, int(th * 0.78))
    base_xs = np.where(tight[base_y0:, :, 3] > 40)[1]
    if len(base_xs) > 0:
        base_cx = 0.5 * (float(base_xs.min()) + float(base_xs.max()))
    else:
        base_cx = 0.5 * tw

    # Authentic relative height with clean breathing room inside the square
    rel_h = th / max(king_height, 1.0)
    target_h = int(round(224.0 * (0.14 + 0.86 * rel_h)))
    target_h = max(160, min(226, target_h))
    scale = target_h / float(th)
    new_w = int(round(tw * scale))
    if new_w > 214:
        scale = 214.0 / float(tw)
        new_w = 214
        target_h = int(round(th * scale))

    resized = cv2.resize(tight, (new_w, target_h), interpolation=cv2.INTER_AREA if scale < 1.0 else cv2.INTER_LANCZOS4)
    canvas = np.zeros((256, 256, 4), dtype=np.uint8)

    # Align the piece's turned base center horizontally to x = 128 (clamped inside canvas)
    scaled_base_cx = base_cx * scale
    left_x = int(round(128.0 - scaled_base_cx))
    left_x = max(6, min(250 - new_w, left_x))

    # Plush vertical centering (balanced visual center, slightly weighted toward base so pieces sit grounded & centered)
    top_y = int(round((256 - target_h) * 0.52))
    top_y = max(8, min(248 - target_h, top_y))

    canvas[top_y:top_y + target_h, left_x:left_x + new_w] = resized
    return canvas


def recenter_existing_set(set_id: str):
    """Recenter an existing Blender-rendered set (e.g. ivory-ebony) with identical base-centroid plush centering."""
    set_dir = os.path.join(OUT_BASE, set_id)
    if not os.path.isdir(set_dir):
        return
    loaded = []
    king_heights = []
    for code in PIECE_ORDER:
        p = os.path.join(set_dir, f"{code}.png")
        if not os.path.isfile(p):
            continue
        im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
        if im is None or im.shape[2] != 4:
            continue
        loaded.append((code, p, im))
        if code[1] == "k":
            ys = np.where(im[:, :, 3] > 20)[0]
            if len(ys):
                king_heights.append(ys.max() - ys.min() + 1)
    king_h = float(np.mean(king_heights)) if king_heights else 220.0
    for code, p, im in loaded:
        framed = frame_piece(im, code[1], king_h)
        cv2.imwrite(p, framed)
    print(f"[{set_id}] Recentered {len(loaded)} sprites on base centroid")


def main():
    os.makedirs(os.path.dirname(DEBUG_SHEET), exist_ok=True)
    sheet_rows = []

    for set_id in SETS:
        src_path = os.path.join(SRC_DIR, f"{set_id}.jpg")
        bgr = cv2.imread(src_path, cv2.IMREAD_COLOR)
        if bgr is None:
            raise FileNotFoundError(src_path)
        h, w, _ = bgr.shape
        spans, bg = find_piece_spans(bgr)
        print(f"[{set_id}] Found 12 spans: {spans}")

        out_dir = os.path.join(OUT_BASE, set_id)
        os.makedirs(out_dir, exist_ok=True)

        # Find exact lowest-energy vertical seam in the base zone (y=480..542) between each pair of adjacent pieces
        full_diff = np.linalg.norm(bgr.astype(np.float32) - bg, axis=2)
        base_col = full_diff[480:542, :].mean(axis=0)
        seams = [max(0, spans[0][0] - 32)]
        for i in range(11):
            a = spans[i][1]
            b = spans[i + 1][0]
            if b > a + 2:
                seam_x = a + int(np.argmin(base_col[a:b]))
            else:
                seam_x = (a + b) // 2
            seams.append(seam_x)
        seams.append(min(w, spans[-1][1] + 32))

        # First pass: segment all 12 pieces to measure true King height for consistent proportions
        raw_pieces = []
        for idx, (x0, x1) in enumerate(spans):
            code = PIECE_ORDER[idx]
            is_white = code[0] == "w"
            cx0 = seams[idx]
            cx1 = seams[idx + 1]
            cy0 = 215
            cy1 = 562
            crop_bgr = bgr[cy0:cy1, cx0:cx1]
            crop_bg = bg[cy0:cy1, cx0:cx1]
            rgba = segment_piece(crop_bgr, crop_bg, is_white)
            raw_pieces.append((code, rgba))

        # Measure King height (average of wK and bK)
        king_heights = []
        for code, rgba in raw_pieces:
            if code[1] == "k":
                ys = np.where(rgba[:, :, 3] > 20)[0]
                if len(ys):
                    king_heights.append(ys.max() - ys.min() + 1)
        king_h = float(np.mean(king_heights)) if king_heights else 290.0

        row_tiles = []
        for idx, (code, rgba) in enumerate(raw_pieces):
            framed = frame_piece(rgba, code[1], king_h)
            out_path = os.path.join(out_dir, f"{code}.png")
            cv2.imwrite(out_path, framed)

            # Build verification tile over alternating dark walnut / light maple square
            tile = np.zeros((128, 128, 3), dtype=np.uint8)
            tile[:, :] = (42, 75, 122) if (idx % 2 == 0) else (184, 213, 230)  # BGR walnut / maple
            small = cv2.resize(framed, (128, 128), interpolation=cv2.INTER_AREA)
            a = small[:, :, 3:4].astype(np.float32) / 255.0
            comp = small[:, :, :3].astype(np.float32) * a + tile.astype(np.float32) * (1.0 - a)
            row_tiles.append(comp.astype(np.uint8))

        sheet_rows.append(np.concatenate(row_tiles, axis=1))
        print(f"[{set_id}] Saved 12 sprites to {out_dir}")

    recenter_existing_set("ivory-ebony")
    sheet = np.concatenate(sheet_rows, axis=0)
    cv2.imwrite(DEBUG_SHEET, sheet)
    print(f"Saved verification contact sheet: {DEBUG_SHEET}")


if __name__ == "__main__":
    main()
