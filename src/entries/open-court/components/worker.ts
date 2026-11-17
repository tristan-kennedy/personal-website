import type { Env } from "./court";

export { Court } from "./court";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/court")
      return env.COURT.getByName("centre").fetch(request);
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
