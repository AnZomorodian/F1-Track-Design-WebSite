import { useParams, Link, useLocation } from "wouter";
import { useGetTrack, useLikeTrack, useDeleteTrack } from "@workspace/api-client-react";
import { TrackMap } from "@/components/track/TrackMap";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { MapPin, User, Calendar, Heart, Download, Edit2, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export function TrackDetail() {
  const params = useParams();
  const id = params.id!;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const { data: track, isLoading } = useGetTrack(id);
  const likeTrack = useLikeTrack();
  const deleteTrack = useDeleteTrack();

  if (isLoading) {
    return <div className="flex-1 flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!track) {
    return <div className="flex-1 flex items-center justify-center font-mono">Track not found</div>;
  }

  const isOwner = user?.id === track.authorId;

  const handleLike = async () => {
    try {
      await likeTrack.mutateAsync({ trackId: track.id });
      queryClient.invalidateQueries({ queryKey: ["/api/tracks", track.id] });
      toast.success("Track liked!");
    } catch (e) {
      toast.error("Failed to like track");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this track forever?")) return;
    try {
      await deleteTrack.mutateAsync({ trackId: track.id });
      toast.success("Track deleted");
      setLocation("/tracks");
    } catch (e) {
      toast.error("Failed to delete");
    }
  };

  const handleDownload = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(track.data, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", track.name.replace(/\s+/g, '_') + ".json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <div className="border-b border-border bg-card/30 p-6 md:p-8">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl md:text-5xl font-bold uppercase tracking-tighter">{track.name}</h1>
                <div className="px-2 py-1 rounded bg-secondary/10 text-secondary border border-secondary/20 text-xs font-mono font-bold">
                  {track.data.waypoints.length} WPs
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm font-mono text-muted-foreground mt-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  {track.country}
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  {track.authorName}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  {format(new Date(track.createdAt), "MMM d, yyyy")}
                </div>
              </div>

              {track.description && (
                <p className="mt-6 max-w-2xl text-muted-foreground">{track.description}</p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={handleLike} className="font-mono">
                <Heart className="w-4 h-4 mr-2" /> {track.likes}
              </Button>
              <Button variant="outline" onClick={handleDownload} className="font-mono">
                <Download className="w-4 h-4 mr-2" /> JSON
              </Button>
              {isOwner && (
                <>
                  <Button asChild className="font-mono bg-primary hover:bg-primary/90 text-primary-foreground">
                    <Link href={`/designer/${track.id}`}>
                      <Edit2 className="w-4 h-4 mr-2" /> Editor
                    </Link>
                  </Button>
                  <Button variant="destructive" size="icon" onClick={handleDelete}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Map View */}
      <div className="flex-1 bg-[#050505] p-4 relative min-h-[500px]">
        <div className="absolute inset-0 max-w-7xl mx-auto p-8">
          <TrackMap track={track.data} interactive={false} className="w-full h-full" />
        </div>
      </div>
    </div>
  );
}