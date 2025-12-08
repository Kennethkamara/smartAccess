"use client";

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(`${WS_URL}/ws`, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('✅ WebSocket connected');
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    // Listen for desk events
    socket.on('desk-event', ({ event, data }: { event: string; data: any }) => {
      console.log('📊 Desk event:', event, data);
      queryClient.invalidateQueries({ queryKey: ['desks'] });
      queryClient.invalidateQueries({ queryKey: ['desk-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-desk-bookings'] });
    });

    // Listen for appointment events
    socket.on('appointment-event', ({ event, data }: { event: string; data: any }) => {
      console.log('📅 Appointment event:', event, data);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
    });

    // Listen for visitor events
    socket.on('visitor-event', ({ event, data }: { event: string; data: any }) => {
      console.log('👤 Visitor event:', event, data);
      queryClient.invalidateQueries({ queryKey: ['visitors'] });
    });

    // Listen for meeting events
    socket.on('meeting-event', ({ event, data }: { event: string; data: any }) => {
      console.log('🏢 Meeting event:', event, data);
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      queryClient.invalidateQueries({ queryKey: ['meeting-rooms'] });
      queryClient.invalidateQueries({ queryKey: ['my-meeting-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['online-meetings'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [queryClient]);

  return <>{children}</>;
}

