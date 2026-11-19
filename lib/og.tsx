import "server-only"
import { ImageResponse } from "next/og"
import { cacheLife } from "next/cache"

export const GREEN = "#55FF55"
export const OG_SIZE = { width: 1200, height: 630 }

// next/og can't read the woff2 that next/font ships, so this pulls a ttf subset of just the
// characters drawn. Cached so the images prerender at build
export async function vt323(text: string): Promise<ArrayBuffer> {
    "use cache"
    // The font never changes, so the images never need drawing again after the build
    cacheLife({ stale: Infinity, revalidate: Infinity, expire: Infinity })
    const css = await fetch(
        `https://fonts.googleapis.com/css2?family=VT323&text=${encodeURIComponent(text)}`
    ).then(r => r.text())
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1]
    if (!url) throw new Error("No VT323 font file in the Google Fonts response")
    return fetch(url).then(r => r.arrayBuffer())
}

export type Card = {
    // Green header bar, with an optional right-hand side like a project's status
    bar: string
    barRight?: string
    title: string
    summary?: string
    // The terminal path for this page, shown as the prompt
    path: string
}

// Inside width of the screen in pixels, and VT323's glyph width per pixel of font size
const TEXT_W = 1020
const CHAR_EM = 0.4
const fits = (px: number) => Math.floor(TEXT_W / (px * CHAR_EM))

// Wraps on spaces into at most max lines of n characters. Words longer than a line get split,
// and text that doesn't fit ends in an ellipsis
export function wrap(text: string, n: number, max: number): string[] {
    const lines: string[] = []
    let line = ""
    for (let word of text.split(/\s+/).filter(Boolean)) {
        while (word.length > n) {
            if (line) lines.push(line)
            lines.push(word.slice(0, n))
            word = word.slice(n)
            line = ""
        }
        if (!line) line = word
        else if (line.length + 1 + word.length <= n) line += " " + word
        else {
            lines.push(line)
            line = word
        }
    }
    if (line) lines.push(line)
    if (lines.length <= max) return lines
    const kept = lines.slice(0, max)
    kept[max - 1] = kept[max - 1].slice(0, n - 1).trimEnd() + "…"
    return kept
}

// Cuts the last part of a path DOS style (~1) so the prompt stays on one line
export function shortPath(path: string, n: number): string {
    if (path.length <= n) return path
    const cut = path.lastIndexOf("/") + 1
    const file = path.slice(cut)
    const dot = file.lastIndexOf(".")
    const ext = dot > 0 ? file.slice(dot) : ""
    const room = n - cut - ext.length - 2
    if (room < 1) return path.slice(0, n - 1) + "…"
    return path.slice(0, cut) + file.slice(0, room).trimEnd() + "~1" + ext
}

// A share image that looks like the terminal showing this page
export async function terminalCard(c: Card) {
    const glow = (rgb: string) => `0 0 16px rgba(${rgb},0.45)`
    // Big on one line when it fits, smaller on two when it doesn't
    const big = wrap(c.title, fits(116), 1)
    const titleSize = big[0] === c.title ? 116 : 88
    const title = titleSize === 116 ? big : wrap(c.title, fits(88), 2)
    const summary = c.summary ? wrap(c.summary, fits(40), 2) : []
    // Room for the cursor after the >
    const prompt = shortPath(c.path, fits(52) - 3) + ">"
    const text = [c.bar, c.barRight, ...title, ...summary, prompt].join("")
    return new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                background: "#000000",
                padding: 36,
            }}>
            <div
                style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    padding: "40px 52px",
                    borderRadius: 36,
                    border: "2px solid #1C2A20",
                    background: "radial-gradient(ellipse at 50% 50%, #0B0D0B 0%, #000000 80%)",
                    fontFamily: "VT323",
                    color: "#AAAAAA",
                }}>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        height: 56,
                        padding: "0 22px",
                        background: GREEN,
                        color: "#000000",
                        fontSize: 42,
                    }}>
                    <span>{c.bar}</span>
                    {c.barRight && <span>{c.barRight}</span>}
                </div>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        marginTop: 44,
                        fontSize: titleSize,
                        lineHeight: 1,
                        color: "#FFFFFF",
                        textShadow: glow("255,255,255"),
                    }}>
                    {title.map((l, i) => (
                        <span key={i}>{l}</span>
                    ))}
                </div>
                {summary.length > 0 && (
                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            marginTop: 24,
                            fontSize: 40,
                            lineHeight: 1.15,
                        }}>
                        {summary.map((l, i) => (
                            <span key={i}>{l}</span>
                        ))}
                    </div>
                )}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        marginTop: "auto",
                        fontSize: 52,
                        color: GREEN,
                        textShadow: glow("85,255,85"),
                    }}>
                    {prompt}
                    <div
                        style={{
                            width: 26,
                            height: 44,
                            marginLeft: 4,
                            background: GREEN,
                            boxShadow: glow("85,255,85"),
                        }}
                    />
                </div>
            </div>
        </div>,
        { ...OG_SIZE, fonts: [{ name: "VT323", data: await vt323(text) }] }
    )
}
