import { Router, type IRouter } from "express";
import { getStats } from "../lib/storage";

const router: IRouter = Router();

router.get("/stats/overview", async (_req, res) => {
  const stats = await getStats();
  res.json(stats);
});

export default router;
