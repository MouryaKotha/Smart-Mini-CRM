import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const { user, showToast } = useAuth();

  const addNotification = (message, type = 'info') => {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications(prev => [{ message, type, time, read: false, id: Date.now() }, ...prev].slice(0, 20));
  };

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setIsConnected(false);
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    const newSocket = io(socketUrl, {
      transports: ['websocket'],
      autoConnect: true,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      newSocket.emit('join', { userId: user._id, role: user.role });
    });

    // Lead assigned to this agent
    newSocket.on('new_lead_assigned', (data) => {
      showToast(data.message, 'success');
      addNotification(`🎯 New lead assigned: "${data.leadName}" (${data.priority} priority)`, 'success');
      setRefreshTrigger(prev => prev + 1);
    });

    // Admin: lead distributed by engine
    newSocket.on('lead_distributed', (data) => {
      showToast(`Lead "${data.leadName}" routed to ${data.agentName} via ${data.algorithm}.`, 'info');
      addNotification(`⚡ Lead "${data.leadName}" assigned to ${data.agentName}`, 'info');
      setRefreshTrigger(prev => prev + 1);
    });

    // Settings changed
    newSocket.on('settings_updated', (data) => {
      showToast(data.message, 'warning');
      addNotification(`⚙️ ${data.message}`, 'warning');
      setRefreshTrigger(prev => prev + 1);
    });

    // General dashboard refresh
    newSocket.on('dashboard_kpi_update', () => {
      setRefreshTrigger(prev => prev + 1);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected, refreshTrigger, setRefreshTrigger, notifications, addNotification, markAllRead }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
