import { Link, useLocation } from "wouter";
import { Flag, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 group">
            <Flag className="h-5 w-5 text-primary group-hover:text-secondary transition-colors" />
            <span className="font-bold text-lg tracking-wider uppercase font-mono">
              Apex
            </span>
          </Link>
          
          <div className="hidden md:flex gap-4">
            <Link href="/tracks" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Gallery
            </Link>
            <Link href="/designer" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Designer
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <Link href="/profile" className="flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-foreground transition-colors">
                <UserIcon className="h-4 w-4" />
                {user.username}
              </Link>
              <Button variant="ghost" size="icon" onClick={() => { logout(); setLocation("/"); }}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button asChild variant="secondary" className="font-mono uppercase tracking-wide text-xs">
              <Link href="/login">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}