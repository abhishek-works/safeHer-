import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../auth/AuthContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  joinIncidentRoom: (incidentId: string) => void;
  leaveIncidentRoom: (incidentId: string) => void;
  sendLocationUpdate: (loc: { latitude: number; longitude: number; accuracy?: number; incidentId?: string }) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const DEFAULT_PROD_BACKEND = 'https://safeher-backend-t1fb.onrender.com';
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 
      (typeof window !== 'undefined' && window.location.hostname.includes('render.com') ? DEFAULT_PROD_BACKEND : (window.location.port === '5173' ? 'http://localhost:5000' : '/'));
    const newSocket = io(socketUrl, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 1000
    });

    newSocket.on('connect', () => {
      console.log('✅ Real-time Socket.IO Connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.warn('⚠️ Real-time Socket.IO Disconnected:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket Connection Error:', err.message);
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token, user?.id]);

  const joinIncidentRoom = (incidentId: string) => {
    socket?.emit('incident:join', { incidentId });
  };

  const leaveIncidentRoom = (incidentId: string) => {
    socket?.emit('incident:leave', { incidentId });
  };

  const sendLocationUpdate = (loc: { latitude: number; longitude: number; accuracy?: number; incidentId?: string }) => {
    socket?.emit('location:update', loc);
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected, joinIncidentRoom, leaveIncidentRoom, sendLocationUpdate }}>
      {children}
    </SocketContext.Provider>
  );
};

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
}
