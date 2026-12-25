import { io } from 'socket.io-client';

export function createNetwork() {
  const socket = io({ transports: ['websocket', 'polling'] });
  return socket;
}
