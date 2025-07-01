import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '@/store/app';

export const useWebSocket = () => {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const { addNotification } = useAppStore();

  const handleWebSocketMessage = useCallback(
    (message: { type: string; payload?: { title?: string } }) => {
      switch (message.type) {
        case 'content:new':
          addNotification({
            type: 'info',
            title: 'New Content',
            message: String(message.payload?.title || 'New item available'),
            duration: 5000,
          });
          break;

        case 'content:updated':
          // Handled by IPC data:updated event
          break;

        case 'analysis:completed':
          addNotification({
            type: 'success',
            title: 'Analysis Complete',
            message: 'Content analysis finished',
            duration: 3000,
          });
          break;

        default:
          // Unknown message types are silently ignored
          break;
      }
    },
    [addNotification]
  );

  useEffect(() => {
    isMountedRef.current = true;

    // WebSocket is disabled — the Electron app uses IPC for real-time updates.
    // Re-enable connectWebSocket() call if a WS server is added in the future.

    return () => {
      isMountedRef.current = false;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [addNotification, handleWebSocketMessage]);

  const sendMessage = useCallback((message: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  return { sendMessage };
};
