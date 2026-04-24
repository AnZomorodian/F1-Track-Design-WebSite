import { Router, type IRouter } from "express";
import {
  CreateTrackBody,
  DeleteTrackParams,
  GetTrackParams,
  LikeTrackParams,
  ListTracksQueryParams,
  UpdateTrackBody,
  UpdateTrackParams,
} from "@workspace/api-zod";
import {
  createTrack,
  deleteTrack,
  getTrackById,
  likeTrack,
  listTracks,
  updateTrack,
} from "../lib/storage";

const router: IRouter = Router();

router.get("/tracks", async (req, res) => {
  const parsed = ListTracksQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_query" });
    return;
  }
  const tracks = await listTracks(parsed.data.authorId);
  res.json(tracks);
});

router.get("/tracks/popular", async (_req, res) => {
  const all = await listTracks();
  const sorted = [...all].sort((a, b) => {
    if (b.likes !== a.likes) return b.likes - a.likes;
    return b.createdAt.localeCompare(a.createdAt);
  });
  res.json(sorted.slice(0, 8));
});

router.post("/tracks", async (req, res) => {
  const parsed = CreateTrackBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_body", details: parsed.error });
    return;
  }
  const track = await createTrack({
    name: parsed.data.name,
    country: parsed.data.country,
    description: parsed.data.description,
    authorId: parsed.data.authorId,
    data: parsed.data.data,
  });
  res.json(track);
});

router.get("/tracks/:trackId", async (req, res) => {
  const params = GetTrackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "invalid_params" });
    return;
  }
  const track = await getTrackById(params.data.trackId);
  if (!track) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json(track);
});

router.put("/tracks/:trackId", async (req, res) => {
  const params = UpdateTrackParams.safeParse(req.params);
  const body = UpdateTrackBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "invalid_request" });
    return;
  }
  const updated = await updateTrack(params.data.trackId, {
    name: body.data.name,
    country: body.data.country,
    description: body.data.description,
    data: body.data.data,
  });
  if (!updated) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json(updated);
});

router.delete("/tracks/:trackId", async (req, res) => {
  const params = DeleteTrackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "invalid_params" });
    return;
  }
  const ok = await deleteTrack(params.data.trackId);
  res.json({ success: ok });
});

router.post("/tracks/:trackId/like", async (req, res) => {
  const params = LikeTrackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "invalid_params" });
    return;
  }
  const updated = await likeTrack(params.data.trackId);
  if (!updated) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json(updated);
});

export default router;
