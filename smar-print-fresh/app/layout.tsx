import type {Metadata} from "next";import "./globals.css";
export const metadata:Metadata={title:"SmartPrint | Online Print Order",description:"SmartPrint online print and document order"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="bn"><body>{children}</body></html>}
