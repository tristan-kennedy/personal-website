import { serveAgents, varyOnAccept } from "./agents/serve";
import {
  Court,
  type Env as CourtEnv,
} from "./entries/open-court/components/court";

export { Court };

interface Env extends CourtEnv {
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/court")
      return env.COURT.getByName("centre").fetch(request);
    return (
      (await serveAgents(request, url, env.ASSETS)) ??
      varyOnAccept(await env.ASSETS.fetch(request))
    );
  },
} satisfies ExportedHandler<Env>;
