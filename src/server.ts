import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server";
import { dbReady } from "./db/client.server";

const fetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  async fetch(request, options) {
    // Migrations must finish before serving (cold-boot race).
    await dbReady();
    return fetch(request, options);
  },
});
