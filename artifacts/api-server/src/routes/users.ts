import { Router, type IRouter } from "express";
import { CreateUserBody, GetUserParams } from "@workspace/api-zod";
import {
  countTracksByAuthor,
  createUser,
  getUserById,
  listUsers,
} from "../lib/storage";

const router: IRouter = Router();

router.get("/users", async (_req, res) => {
  const users = await listUsers();
  const enriched = await Promise.all(
    users.map(async (u) => ({
      id: u.id,
      username: u.username,
      createdAt: u.createdAt,
      trackCount: await countTracksByAuthor(u.id),
    })),
  );
  res.json(enriched);
});

router.post("/users", async (req, res) => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_body", details: parsed.error });
    return;
  }
  const user = await createUser(parsed.data.username);
  res.json({
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
    trackCount: await countTracksByAuthor(user.id),
  });
});

router.get("/users/:userId", async (req, res) => {
  const params = GetUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "invalid_params" });
    return;
  }
  const user = await getUserById(params.data.userId);
  if (!user) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json({
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
    trackCount: await countTracksByAuthor(user.id),
  });
});

export default router;
