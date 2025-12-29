"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { LayoutDashboard, Server, Users, UserCircle, MonitorPlay, CreditCard, Settings, MessageSquare } from "lucide-react"

export function MainNav({
    className,
    ...props
}: React.HTMLAttributes<HTMLElement>) {
    const pathname = usePathname()

    const routes = [
        {
            href: "/",
            label: "Dashboard",
            icon: LayoutDashboard,
            active: pathname === "/",
        },
        {
            href: "/services",
            label: "Serviços",
            icon: Server,
            active: pathname.startsWith("/services"),
        },
        {
            href: "/accounts",
            label: "Contas",
            icon: UserCircle,
            active: pathname.startsWith("/accounts"),
        },
        {
            href: "/profiles",
            label: "Perfis (Telas)",
            icon: MonitorPlay,
            active: pathname.startsWith("/profiles"),
        },
        {
            href: "/customers",
            label: "Clientes",
            icon: Users,
            active: pathname.startsWith("/customers"),
        },
        {
            href: "/subscriptions",
            label: "Assinaturas",
            icon: CreditCard,
            active: pathname.startsWith("/subscriptions"),
        },
        {
            href: "/settings/templates",
            label: "Templates",
            icon: MessageSquare,
            active: pathname.startsWith("/settings/templates"),
        },
        {
            href: "/settings",
            label: "Configurações",
            icon: Settings,
            active: pathname === "/settings",
        },
    ]

    return (
        <nav
            className={cn("flex flex-col space-y-2 lg:space-y-2", className)}
            {...props}
        >
            {routes.map((route) => (
                <Link
                    key={route.href}
                    href={route.href}
                    className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:text-primary",
                        route.active
                            ? "bg-primary/10 text-primary hover:text-primary"
                            : "text-muted-foreground"
                    )}
                >
                    <route.icon className="h-4 w-4" />
                    {route.label}
                </Link>
            ))}
        </nav>
    )
}
