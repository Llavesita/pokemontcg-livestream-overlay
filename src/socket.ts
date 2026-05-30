import { io } from 'socket.io-client';

// Connect to the same origin, which works for both dev and prod
export const socket = io();
