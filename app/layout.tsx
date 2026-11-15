import type { Metadata } from "next"
import { Archivo_Black, Atkinson_Hyperlegible, VT323 } from "next/font/google"
import "./globals.css"

const vt323 = VT323({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-vt323",
})

const archivo = Archivo_Black({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-archivo",
})

const atkinson = Atkinson_Hyperlegible({
    weight: ["400", "700"],
    style: ["normal", "italic"],
    subsets: ["latin"],
    variable: "--font-atkinson",
})

export const metadata: Metadata = {
    title: "skyclo",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${vt323.variable} ${archivo.variable} ${atkinson.variable}`}>
            <body className="bg-cga-black">{children}</body>
        </html>
    )
}
