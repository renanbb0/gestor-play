"use client"

import { MainNav } from "@/components/dashboard/main-nav"
import { UserNav } from "@/components/dashboard/user-nav"
import { PlayCircle, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useState } from "react"
import { SidebarToggle } from "@/components/dashboard/SidebarToggle"
import { cn } from "@/lib/utils"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true)

    return (
        <div className="flex min-h-screen flex-col lg:flex-row bg-[#0A0A0A] bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-purple-900/20 via-[#0A0A0A] to-[#0A0A0A] font-sans selection:bg-purple-500/30">
            {/* Mobile Header */}
            <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/10 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
                <div className="flex items-center gap-2">
                    <PlayCircle className="w-6 h-6 text-purple-500" />
                    <span className="font-bold text-lg tracking-tight text-zinc-100">GestorPlay</span>
                </div>
                <div className="flex items-center gap-2">
                    <UserNav />
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="outline" size="icon" className="border-white/10 bg-white/5 hover:bg-white/10">
                                <Menu className="h-4 w-4" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-[240px] sm:w-[300px] bg-zinc-950 border-r border-white/10">
                            <div className="flex items-center gap-2 mb-8 mt-4">
                                <PlayCircle className="w-6 h-6 text-purple-500" />
                                <span className="font-bold text-lg tracking-tight text-white">GestorPlay</span>
                            </div>
                            <MainNav />
                        </SheetContent>
                    </Sheet>
                </div>
            </div>

            {/* Desktop Sidebar Toggle Button (Fixed on screen) */}
            <div
                className={cn(
                    "hidden lg:block fixed top-6 z-[60] transition-all duration-300 ease-in-out",
                    isSidebarOpen ? "left-[260px]" : "left-6"
                )}
            >
                <SidebarToggle open={isSidebarOpen} setOpen={setIsSidebarOpen} />
            </div>

            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    "hidden lg:flex flex-col border-r border-white/10 min-h-screen p-6 fixed inset-y-0 left-0 bg-zinc-950 z-50 transition-all duration-300 ease-in-out pt-20",
                    isSidebarOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full"
                )}
            >
                <div className="flex items-center gap-2 mb-8 px-2">
                    <div className="relative">
                        <div className="absolute inset-0 bg-purple-600 blur-lg opacity-40 rounded-full"></div>
                        <PlayCircle className="w-8 h-8 text-purple-500 relative z-10" />
                    </div>
                    <span className="font-bold text-2xl tracking-tight text-white">GestorPlay</span>
                </div>
                <MainNav className="flex-1 text-zinc-400" />
                <div className="flex items-center gap-4 border-t border-white/10 pt-4 px-2">
                    <UserNav />
                    <div className="flex flex-col space-y-0.5">
                        <span className="text-sm font-medium text-zinc-200">Conta Admin</span>
                        <span className="text-xs text-muted-foreground text-emerald-500 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Online
                        </span>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main
                className={cn(
                    "flex-1 p-4 lg:p-8 pt-6 transition-all duration-300 ease-in-out",
                    isSidebarOpen ? "lg:pl-64" : "lg:pl-24"
                )}
            >
                {/* Spacer for the fixed toggle button when sidebar is closed/open? 
                    Actually, if open, button is inside sidebar area? No, fixed.
                    If closed, button needs to be visible. "fixed top-6 left-6" works for both.
                    When open, it might overlay the logo. I added pt-20 to sidebar to push content down.
                */}
                {children}
            </main>
        </div>
    )
}
