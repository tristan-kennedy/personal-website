import { DurableObject } from "cloudflare:workers";
import { Room, type ClientMessage, type RoomState } from "./room";

export interface Env {
  COURT: DurableObjectNamespace<Court>;
}

const idOf = (ws: WebSocket) =>
  (ws.deserializeAttachment() as { id: string } | null)?.id;

export class Court extends DurableObject<Env> {
  private room: Room;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
    this.room = new Room(
      (id, message) => {
        for (const ws of ctx.getWebSockets(id))
          try {
            ws.send(JSON.stringify(message));
          } catch {}
      },
      (state) => void ctx.storage.put("room", state),
    );
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<RoomState>("room");
      const connected = ctx
        .getWebSockets()
        .map(idOf)
        .filter((id): id is string => !!id);
      this.room.restore(saved, connected);
    });
  }

  async fetch(request: Request) {
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("Expected a WebSocket", { status: 426 });
    if (this.room.full)
      return new Response("The stands are full", { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair();
    const id = crypto.randomUUID().slice(0, 8);
    this.ctx.acceptWebSocket(server, [id]);
    server.serializeAttachment({ id });
    this.room.join(id);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const id = idOf(ws);
    if (!id || typeof data !== "string" || data.length > 600) return;
    let message: ClientMessage;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (message && typeof message === "object") this.room.receive(id, message);
  }

  async webSocketClose(ws: WebSocket, code: number) {
    this.leave(ws);
    try {
      ws.close(code === 1005 ? 1000 : code, "Bye");
    } catch {}
  }

  async webSocketError(ws: WebSocket) {
    this.leave(ws);
  }

  private leave(ws: WebSocket) {
    const id = idOf(ws);
    if (id) this.room.drop(id);
  }
}
