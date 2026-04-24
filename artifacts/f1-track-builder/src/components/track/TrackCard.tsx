import { Link } from "wouter";
import type { Track } from "@workspace/api-client-react";
import { TrackMap } from "@/components/track/TrackMap";
import { Heart, MapPin, User as UserIcon } from "lucide-react";
import { format } from "date-fns";

interface TrackCardProps {
  track: Track;
}

export function TrackCard({ track }: TrackCardProps) {
  return (
    <Link href={`/tracks/${track.id}`}>
      <div className="group border border-border/50 bg-card rounded-lg overflow-hidden hover:border-primary/50 transition-colors cursor-pointer flex flex-col h-full hover:shadow-[0_0_30px_-10px_rgba(255,42,109,0.3)]">
        <div className="aspect-[5/3] bg-[#050505] p-4 relative border-b border-border/50 group-hover:bg-black transition-colors">
          <TrackMap track={track.data} interactive={false} />
          
          <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded bg-background/80 backdrop-blur border border-border/50 text-xs font-mono">
            <Heart className="w-3 h-3 text-primary" />
            <span>{track.likes}</span>
          </div>
        </div>
        
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-2">
            <h3 className="font-bold font-sans text-lg uppercase tracking-tight line-clamp-1">{track.name}</h3>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground mb-4">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span className="truncate">{track.country}</span>
            </div>
            <div className="flex items-center gap-1">
              <UserIcon className="w-3 h-3" />
              <span className="truncate">{track.authorName}</span>
            </div>
          </div>
          
          <div className="mt-auto flex items-center justify-between text-[10px] font-mono text-muted-foreground/70 uppercase tracking-widest border-t border-border/30 pt-3">
            <span>{track.data.waypoints.length} WPs</span>
            <span>{track.data.corners.length} Turns</span>
            <span>{format(new Date(track.createdAt), "MMM d, yyyy")}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}