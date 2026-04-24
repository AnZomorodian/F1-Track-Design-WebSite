import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useCreateUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Flag } from "lucide-react";

export function Login() {
  const [username, setUsername] = useState("");
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const createUser = useCreateUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || username.length < 2) {
      toast.error("Username must be at least 2 characters");
      return;
    }

    try {
      const user = await createUser.mutateAsync({ data: { username } });
      login(user);
      toast.success(`Welcome back, ${user.username}`);
      setLocation("/designer");
    } catch (error) {
      toast.error("Failed to login");
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-8 rounded-xl border border-border bg-card/50 backdrop-blur-sm relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-primary" />
        
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
            <Flag className="w-8 h-8 text-primary" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center uppercase tracking-tighter mb-2">Telemetry Access</h1>
        <p className="text-center text-muted-foreground font-mono text-xs uppercase tracking-widest mb-8">Enter your engineering alias</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="username" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Username</Label>
            <Input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. adrian_newey"
              className="font-mono h-12 bg-background border-border focus-visible:ring-primary"
              disabled={createUser.isPending}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full h-12 font-mono uppercase tracking-widest font-bold" 
            disabled={createUser.isPending}
          >
            {createUser.isPending ? "Connecting..." : "Initialize"}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}