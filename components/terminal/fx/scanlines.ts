import { warpOffset } from "./bulge"

/**
 * Draws the scanlines and the faint RGB phosphor stripes, bent to match the bulge.
 * `w` and `h` are the screen's CSS size; `ss` is the supersampling factor.
 */
export function drawScanlines(
    canvas: HTMLCanvasElement,
    w: number,
    h: number,
    dpr: number,
    ss: number
) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    const g = canvas.getContext("2d")
    if (!g) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    g.lineWidth = ss

    // dark horizontal lines every 3px, overscanned so the warp never pulls in a bare edge
    const pitch = 3 * ss
    const x0 = -Math.round((w * 0.2) / 16) * 16
    g.strokeStyle = "rgba(0,0,0,0.42)"
    for (let sy = 1.5 * ss - Math.round((h * 0.25) / pitch) * pitch; sy < h * 1.25; sy += pitch) {
        g.beginPath()
        for (let x = x0; x <= w * 1.2; x += 16) {
            const [ox, oy] = warpOffset(x, sy, w, h)
            if (x === x0) g.moveTo(x - ox, sy - oy)
            else g.lineTo(x - ox, sy - oy)
        }
        g.stroke()
    }

    // red, green and blue vertical stripes, one device column each
    const stripes = ["rgba(255,0,0,0.035)", "rgba(0,255,0,0.035)", "rgba(0,0,255,0.035)"]
    const y0 = -Math.round((h * 0.25) / 24) * 24
    for (let sx = 0.5 * ss - Math.round((w * 0.15) / ss) * ss; sx < w * 1.15; sx += ss) {
        g.strokeStyle = stripes[((Math.floor(sx / ss) % 3) + 3) % 3]
        g.beginPath()
        for (let y = y0; y <= h * 1.25; y += 24) {
            const [ox, oy] = warpOffset(sx, y, w, h)
            if (y === y0) g.moveTo(sx - ox, y - oy)
            else g.lineTo(sx - ox, y - oy)
        }
        g.stroke()
    }
}
