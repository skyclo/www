import type { TerminalData } from "@/lib/types"
import { CGA, S, type Row } from "../rows"

// The boot's services stopping in reverse, a line every 110ms. el is ms since log off
export function shutdownRows(el: number, data: TerminalData): Row[] {
    const W = CGA.gray
    const B = CGA.white
    const stopped = (name: string): Row => ({
        segs: [S("[", W), S("  OK  ", CGA.lgreen), S(`] Stopped ${name}.svc`, W)],
    })
    const all: Row[] = [
        { segs: [S(`Broadcast message from guest@${data.site.handle}:`, B)] },
        { segs: [S("The system is going down for poweroff NOW!", B)] },
        { segs: [S("")] },
        ...["session", "crtterm", "httpd", "sshd", "netmgr", "homefs", "fsjournal"].map(stopped),
        { segs: [S("disk0: unmounted C:", W)] },
        { segs: [S("power: off", W)] },
    ]
    return all.slice(0, Math.min(all.length, Math.floor(el / 110) + 1))
}
