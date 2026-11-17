/**
 * Displacement map for the curved-glass warp. Red holds the x offset and green the y
 * offset, both centred on 128; edges and corners move most. The SVG filter stretches
 * it to the screen size, so it only needs building once.
 */
export function makeBulgeMap(w = 160, h = 120): string {
    const cv = document.createElement("canvas")
    cv.width = w
    cv.height = h
    const g = cv.getContext("2d")
    if (!g) return ""
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const [dx, dy] = curve((x / (w - 1)) * 2 - 1, (y / (h - 1)) * 2 - 1)
            const i = (y * w + x) * 4
            img.data[i] = Math.round(128 + dx * 127)
            img.data[i + 1] = Math.round(128 + dy * 127)
            img.data[i + 2] = 128
            img.data[i + 3] = 255
        }
    }
    g.putImageData(img, 0, 0)
    return cv.toDataURL("image/png")
}

/** The warp strength in px for a screen this wide (the feDisplacementMap scale) */
export const bulgeScale = (w: number) => Math.round(w * 0.04)

/**
 * How far the warp moves the point (x, y), so lines drawn in JS can follow the curve.
 * The filter shifts by scale × (channel / 255 − 0.5); the map stores 127 × curve, hence 0.498.
 */
export function warpOffset(x: number, y: number, w: number, h: number): [number, number] {
    const sc = bulgeScale(w) * 0.498
    const [dx, dy] = curve((x / w) * 2 - 1, (y / h) * 2 - 1)
    return [sc * dx, sc * dy]
}

/** Barrel curve on -1..1 coordinates */
function curve(nx: number, ny: number): [number, number] {
    return [nx * (ny * ny * 0.75 + nx * nx * 0.25), ny * (nx * nx * 0.75 + ny * ny * 0.25)]
}
