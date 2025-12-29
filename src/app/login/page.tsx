"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { PlayCircle, Lock, Mail } from "lucide-react"

export default function LoginPage() {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    // const supabase = createClientComponentClient() // Connect later

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        // Simulate Login for MVP without backend
        if (email && password) {
            setTimeout(() => {
                setLoading(false)
                router.push("/")
            }, 1000)
        } else {
            setLoading(false)
            setError("Preencha todos os campos")
        }

        // Real Auth Logic:
        /*
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) setError(error.message)
        else router.push('/')
        */
    }

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]" />

            <Card className="w-full max-w-md border-primary/20 bg-card/50 backdrop-blur-xl shadow-2xl shadow-primary/10">
                <CardHeader className="text-center space-y-2">
                    <div className="flex justify-center mb-4">
                        <div className="bg-primary/20 p-3 rounded-full ring-2 ring-primary/50 shadow-[0_0_15px_rgba(168,85,247,0.5)]">
                            <PlayCircle className="w-10 h-10 text-primary" />
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold tracking-tighter bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">GestorPlay</CardTitle>
                    <CardDescription className="text-gray-400">
                        Acesse seu painel de revenda
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="admin@gestorplay.com"
                                    className="pl-10 bg-background/50 border-gray-800 focus:border-primary focus:ring-primary/20"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Senha</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                                <Input
                                    id="password"
                                    type="password"
                                    className="pl-10 bg-background/50 border-gray-800 focus:border-primary focus:ring-primary/20"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>
                        {error && <p className="text-red-500 text-sm font-medium animate-pulse">{error}</p>}
                        <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-5 shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all hover:scale-[1.02]" disabled={loading}>
                            {loading ? "Entrando..." : "Acessar Sistema"}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="justify-center">
                    <p className="text-xs text-gray-500">© 2024 GestorPlay SaaS</p>
                </CardFooter>
            </Card>
        </div>
    )
}
