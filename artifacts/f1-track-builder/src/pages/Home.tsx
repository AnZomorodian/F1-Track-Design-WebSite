import { Link } from "wouter";
import { useListPopularTracks, useGetStatsOverview } from "@workspace/api-client-react";
import { TrackMap } from "@/components/track/TrackMap";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Flag, Activity, Users, Map as MapIcon, ChevronRight } from "lucide-react";
import { TrackCard } from "@/components/track/TrackCard";

export function Home() {
  const { data: popularTracks, isLoading: tracksLoading } = useListPopularTracks();
  const { data: stats, isLoading: statsLoading } = useGetStatsOverview();

  return (
    <div className="flex-1 w-full pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 pb-32 border-b border-border">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
        
        <div className="container mx-auto px-4 relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-mono font-bold uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Apex Track Designer
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 font-sans uppercase">
              Design <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">The Limit</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto font-mono">
              Craft professional-grade racing circuits. Share with the community. Push the boundaries of motorsport geometry.
            </p>
            
            <div className="flex items-center justify-center gap-4">
              <Button asChild size="lg" className="h-12 px-8 font-mono uppercase tracking-widest font-bold">
                <Link href="/designer">Start Designing</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-8 font-mono uppercase tracking-widest font-bold">
                <Link href="/tracks">View Gallery</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 border-b border-border bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center justify-center text-center p-6 border border-border/50 bg-card rounded-lg relative overflow-hidden group">
              <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <MapIcon className="w-8 h-8 text-primary mb-4" />
              <div className="text-4xl font-mono font-bold mb-2">
                {statsLoading ? "..." : stats?.trackCount || 0}
              </div>
              <div className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Circuits Created</div>
            </div>
            
            <div className="flex flex-col items-center justify-center text-center p-6 border border-border/50 bg-card rounded-lg relative overflow-hidden group">
              <div className="absolute inset-0 bg-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Users className="w-8 h-8 text-secondary mb-4" />
              <div className="text-4xl font-mono font-bold mb-2">
                {statsLoading ? "..." : stats?.userCount || 0}
              </div>
              <div className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Engineers</div>
            </div>
            
            <div className="flex flex-col items-center justify-center text-center p-6 border border-border/50 bg-card rounded-lg relative overflow-hidden group">
              <div className="absolute inset-0 bg-yellow-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Activity className="w-8 h-8 text-yellow-500 mb-4" />
              <div className="text-4xl font-mono font-bold mb-2">
                {statsLoading ? "..." : stats?.totalLikes || 0}
              </div>
              <div className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Total Likes</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Tracks */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold font-sans uppercase tracking-tight mb-2">Popular Circuits</h2>
              <p className="text-muted-foreground font-mono text-sm">The most highly rated tracks this week</p>
            </div>
            <Button asChild variant="ghost" className="font-mono uppercase text-xs tracking-wider hidden md:flex items-center gap-2">
              <Link href="/tracks">
                All Tracks <ChevronRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>

          {tracksLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-[300px] rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularTracks?.slice(0, 6).map((track, i) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                >
                  <TrackCard track={track} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}