// hooks/useSocket.js
// Custom hook to manage a single Socket.io connection across the app

import { useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";

let socketInstance = null; // singleton — one connection for the whole session

export function useSocket() {
  const socketRef = useRef(null);

  useEffect(() => {
    // Reuse existing connection or create new one
    if (!socketInstance || !socketInstance.connected) {
      socketInstance = io(SOCKET_URL, {
        transports: ["websocket"],
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
    }
    socketRef.current = socketInstance;

    return () => {
      // Don't disconnect on unmount — keep alive for page navigations
    };
  }, []);

  /** Emit a socket event */
  const emit = useCallback((event, data) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data);
    }
  }, []);

  /** Subscribe to a socket event, auto-cleanup on unmount */
  const on = useCallback((event, handler) => {
    const socket = socketRef.current || socketInstance;
    if (socket) {
      socket.on(event, handler);
      return () => socket.off(event, handler);
    }
    return () => {};
  }, []);

  /** Remove a specific event listener */
  const off = useCallback((event, handler) => {
    const socket = socketRef.current || socketInstance;
    if (socket) socket.off(event, handler);
  }, []);

  return { socket: socketRef.current || socketInstance, emit, on, off };
}
