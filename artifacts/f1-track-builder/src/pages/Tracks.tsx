import { useState } from "react";
import { useListTracks } from "@workspace/api-client-react";
import { TrackCard } from "@/components/track/TrackCard";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function Tracks() {
  const [search, setSearch] = useState("");
  const { data: tracks, isLoading } = useListTracks();

  const filteredTracks = tracks?.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.country.toLowerCase().includes(search.toLowerCase()) ||
    t.authorName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-4xl font-bold uppercase tracking-tighter mb-2">Track Directory</h1>
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Browse community circuits</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tracks..." 
            className="pl-9 font-mono bg-card/50"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-[300px] rounded-lg bg-card animate-pulse border border-border" />
          ))}
        </div>
      ) : filteredTracks?.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-border rounded-lg bg-card/20">
          <p className="text-muted-foreground font-mono uppercase tracking-widest">No tracks found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTracks?.map(track => (
            <TrackCard key={track.id} track={track} />
          ))}
        </div>
      )}
    </div>
  );
}