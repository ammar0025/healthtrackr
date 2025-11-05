import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

export const useSocket = () => {
  const socketRef = useRef(null);
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const connect = () => {
    if (!isAuthenticated || !user || socketRef.current?.connected) return;

    socketRef.current = io('http://localhost:5000', {
      transports: ['websocket'],
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
      socketRef.current.emit('join-user-room', user.id);
    });

    socketRef.current.on('goal-achieved', (data) => {
      toast.success(`🎉 Goal achieved! ${data.type}: ${data.currentValue}/${data.target}`);
    });

    socketRef.current.on('data-synced', (data) => {
      toast.success(`Data synced from ${data.source}`);
    });

    socketRef.current.on('profile-updated', (data) => {
      toast.success('Profile updated');
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
    });
  };

  const disconnect = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return {
    socket: socketRef.current,
    connect,
    disconnect,
  };
};

