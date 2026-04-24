import { useListTracks } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { TrackCard } from "@/components/track/TrackCard";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { User, Activity, Map } from "lucide-react";

export function Profile() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!user) {
      setLocation("/login");
    }
  }, [user, setLocation]);

  const { data: tracks, isLoading } = useListTracks({ authorId: user?.id }, {
    query: { enabled: !!user }
  });

  if (!user) return null;

  const totalLikes = tracks?.reduce((sum, t) => sum + t.likes, 0) || 0;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex items-center gap-6 mb-12 pb-12 border-b border-border">
        <div className="w-24 h-24 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
          <User className="w-12 h-12 text-primary" />
        </div>
        <div>
          <h1 className="text-4xl font-bold uppercase tracking-tighter mb-2">{user.username}</h1>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Lead Engineer</p>
        </div>
        
        <div className="ml-auto flex gap-6">
          <div className="text-center p-4 border border-border/50 rounded-lg bg-card">
            <Map className="w-5 h-5 text-primary mx-auto mb-2" />
            <div className="text-2xl font-mono font-bold">{tracks?.length || 0}</div>
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">Tracks</div>
          </div>
          <div className="text-center p-4 border border-border/50 rounded-lg bg-card">
            <Activity className="w-5 h-5 text-secondary mx-auto mb-2" />
            <div className="text-2xl font-mono font-bold">{totalLikes}</div>
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">Total Likes</div>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-bold uppercase tracking-tight mb-6">Your Circuits</h2>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[300px] rounded-lg bg-card animate-pulse border border-border" />
          ))}
        </div>
      ) : tracks?.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-border rounded-lg bg-card/20">
          <p className="text-muted-foreground font-mono uppercase tracking-widest mb-4">You haven't built any tracks yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {tracks?.map(track => (
            <TrackCard key={track.id} track={track} />
          ))}
        </div>
      )}
    </div>
  );
}