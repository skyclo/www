import type { PageId } from "./rows"

export type MegaAction = "nexit" | "npgup" | "npgdn" | "nhome" | "nend"

export type KeyAction = PageId | MegaAction | "back" | "enter" | "quit" | "plain"

// Number keys typed on an empty prompt
export const NUM_KEYS: Record<string, KeyAction> = {
    "1": "help",
    "2": "home",
    "3": "projects",
    "4": "blog",
    "5": "resume",
    "6": "contact",
    "9": "back",
    "0": "quit",
}

// [key, long label, short label, action]
export type FKey = [string, string, string, KeyAction]

export const MAIN_KEYS: FKey[][] = [
    [["Esc", "Previous", "Prv", "back"]],
    [["1", "Help", "Hlp", "help"]],
    [
        ["2", "Home", "Hom", "home"],
        ["3", "Projects", "Prj", "projects"],
        ["4", "Blog", "Blg", "blog"],
        ["5", "Resume", "Res", "resume"],
        ["6", "Contact", "Con", "contact"],
    ],
    [["Enter", "Open", "Opn", "enter"]],
    [["0", "Log off", "Off", "quit"]],
]

export const MEGA_KEYS: FKey[][] = [
    [
        ["^X", "Exit", "Exit", "nexit"],
        ["^G", "Help", "Help", "mhelp"],
        ["^B", "All Posts", "Posts", "blog"],
    ],
    [
        ["^Y", "Prev Page", "PgUp", "npgup"],
        ["^V", "Next Page", "PgDn", "npgdn"],
    ],
    [
        ["^A", "Line Start", "Home", "nhome"],
        ["^E", "Line End", "End", "nend"],
    ],
]

export const MHELP_KEYS: FKey[][] = [[["Esc", "Return", "Ret", "back"]]]

export type FKeySlot = { gap: string } | { key: string; label: string; action: KeyAction }

// Lays the keys out on one line. Tries long labels, then short labels, then just the keys
export function layoutFKeys(groups: FKey[][], cols: number): FKeySlot[] {
    const label = (k: FKey, tier: number) =>
        tier === 0 ? k[1] + " " : tier === 1 ? k[2] + " " : ""
    const width = (tier: number, gap: number) =>
        groups.reduce(
            (a, g) =>
                a +
                g.reduce((b, k) => b + k[0].length + 1 + label(k, tier).length, 0) +
                g.length -
                1,
            0
        ) +
        gap * (groups.length - 1)
    const [tier, gap] = width(0, 3) <= cols ? [0, 3] : width(1, 2) <= cols ? [1, 2] : [2, 1]
    const out: FKeySlot[] = []
    groups.forEach((g, gi) => {
        if (gi) out.push({ gap: " ".repeat(gap) })
        g.forEach((k, ki) => {
            if (ki) out.push({ gap: " " })
            out.push({ key: k[0] + " ", label: label(k, tier), action: k[3] })
        })
    })
    return out
}
