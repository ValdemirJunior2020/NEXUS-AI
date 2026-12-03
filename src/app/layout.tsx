import type {Metadata} from "next";import "@fontsource/inter/400.css";import "@fontsource/inter/500.css";import "@fontsource/inter/600.css";import "katex/dist/katex.min.css";import "./globals.css";import {Providers} from "@/components/providers";
export const metadata:Metadata={title:"NEXUS AI",description:"Private local AI workspace"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>;}
