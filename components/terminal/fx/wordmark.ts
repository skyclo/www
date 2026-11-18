export type Wordmark = { w: number; h: number; runs: { x: number; y: number; w: number }[] }

// Circled R drawn next to the text
const MARK = [
    "..###..",
    ".#...#.",
    "#..##.#",
    "#.#...#",
    "#.#...#",
    "#..##.#",
    ".#...#.",
    "..###..",
]

// Rasterizes the text in Archivo Black and turns it into runs of lit pixels
export function makeWordmark(text: string): Wordmark | null {
    const W = 150
    const H = 34
    const cv = document.createElement("canvas")
    cv.width = W
    cv.height = H
    const g = cv.getContext("2d", { willReadFrequently: true })
    if (!g) return null
    const family = getComputedStyle(document.documentElement)
        .getPropertyValue("--font-archivo")
        .trim()
    g.fillStyle = "#fff"
    g.setTransform(1, 0, -0.28, 1, 8, 0)
    g.font = `29px ${family || '"Archivo Black"'}, "Arial Black", Impact, sans-serif`
    g.textBaseline = "alphabetic"
    g.fillText(text, 4, 25)
    g.setTransform(1, 0, 0, 1, 0, 0)

    const d = g.getImageData(0, 0, W, H).data
    const on = (x: number, y: number) => d[(y * W + x) * 4 + 3] > 110
    let minX = W
    let maxX = 0
    let minY = H
    let maxY = 0
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
            if (on(x, y)) {
                minX = Math.min(minX, x)
                maxX = Math.max(maxX, x)
                minY = Math.min(minY, y)
                maxY = Math.max(maxY, y)
            }
    if (maxX < minX) return null

    const runs: Wordmark["runs"] = []
    for (let y = minY; y <= maxY; y++) {
        let x = minX
        while (x <= maxX) {
            if (!on(x, y)) {
                x++
                continue
            }
            let e = x
            while (e + 1 <= maxX && on(e + 1, y)) e++
            runs.push({ x: x - minX, y: y - minY, w: e - x + 1 })
            x = e + 1
        }
    }
    const rx = maxX - minX + 3
    MARK.forEach((ln, y) =>
        [...ln].forEach((c, x) => {
            if (c === "#") runs.push({ x: rx + x, y, w: 1 })
        })
    )
    return { w: rx + 8, h: maxY - minY + 1, runs }
}
