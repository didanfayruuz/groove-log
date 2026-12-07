import { z } from "zod";
import { asyncHandler } from "../../lib/async-handler";
import * as service from "./releases.service";

const idParamSchema = z.string().uuid("ID release tidak valid");

export const detail = asyncHandler(async (req, res) => {
  const id = idParamSchema.parse(req.params.id);
  res.json({ data: await service.getReleaseDetail(id) });
});