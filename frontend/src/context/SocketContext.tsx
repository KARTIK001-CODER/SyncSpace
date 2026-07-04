import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  onlineUsers: Record<string, 'online' | 'away' | 'busy' | 'offline'>;
  changePresenceStatus: (status: 'online' | 'away' | 'busy' | 'offline') => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Record<string, 'online' | 'away' | 'busy' | 'offline'>>({});

  useEffect(() => {
    if (!user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // Use relative URL so Vite proxy handles it; pass auth token
    const newSocket = io('', {
      transports: ['websocket', 'polling'],
      auth: { token }
    });

    newSocket.on('connect', () => {
      console.log('Socket.IO connected to backend');
      newSocket.emit('registerUser', user.id);
    });

    // Handle incoming presence updates
    newSocket.on('presenceChange', ({ userId, status }: { userId: string; status: 'online' | 'away' | 'busy' | 'offline' }) => {
      setOnlineUsers((prev) => ({
        ...prev,
        [userId]: status
      }));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, token]);

  const changePresenceStatus = (status: 'online' | 'away' | 'busy' | 'offline') => {
    if (socket && user) {
      socket.emit('changeStatus', { userId: user.id, status });
    }
  };

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, changePresenceStatus }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
};
export default SocketContext;
