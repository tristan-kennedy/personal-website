import { Room, type ClientMessage, type ServerMessage } from "./room";

export type LinkStatus = "connecting" | "online" | "offline" | "reconnecting";

export interface Link {
  send: (message: ClientMessage) => void;
  latency: () => number;
  status: () => LinkStatus;
}

const LOCAL = "local";
const OPEN_TIMEOUT = 4000;

function localRoom(receive: (message: ServerMessage) => void) {
  const room = new Room((id, message) => {
    if (id === LOCAL) queueMicrotask(() => receive(structuredClone(message)));
  });
  room.join(LOCAL);
  return (message: ClientMessage) => room.receive(LOCAL, message);
}

export function connect(
  receive: (message: ServerMessage) => void,
  changed: (status: LinkStatus) => void,
): Link {
  let status: LinkStatus = "connecting";
  let socket: WebSocket | null = null;
  let local: ((message: ClientMessage) => void) | null = null;
  let rtt = 0.08;
  let pingSent = 0;
  let everOpened = false;
  let retries = 0;

  const setStatus = (next: LinkStatus) => {
    status = next;
    changed(next);
  };

  const goLocal = () => {
    socket = null;
    local = localRoom(receive);
    setStatus("offline");
  };

  const open = () => {
    const url = new URL("/api/court", location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      return goLocal();
    }
    socket = ws;
    const timeout = setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN && !everOpened) {
        ws.close();
        goLocal();
      }
    }, OPEN_TIMEOUT);

    ws.onopen = () => {
      clearTimeout(timeout);
      everOpened = true;
      retries = 0;
      setStatus("online");
    };
    ws.onmessage = (event) => {
      if (event.data === "pong") {
        rtt = rtt * 0.7 + ((performance.now() - pingSent) / 1000) * 0.3;
        return;
      }
      try {
        receive(JSON.parse(event.data));
      } catch {}
    };
    ws.onclose = () => {
      clearTimeout(timeout);
      if (socket !== ws) return;
      if (!everOpened) return goLocal();
      setStatus("reconnecting");
      const wait = Math.min(8000, 500 * 2 ** retries++);
      setTimeout(open, wait);
    };
  };

  setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN) {
      pingSent = performance.now();
      socket.send("ping");
    }
  }, 4000);

  open();

  return {
    send(message) {
      if (local) return local(message);
      if (socket?.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify(message));
    },
    latency: () => (local ? 0 : rtt),
    status: () => status,
  };
}
