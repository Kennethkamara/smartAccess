"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import Navigation from "@/components/Navigation";
import { Video, Phone, PhoneOff, Mic, MicOff, VideoOff, Users, X } from "lucide-react";

export default function JoinMeetingPage() {
  const params = useParams();
  const router = useRouter();
  const meetingId = params.id as string;
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isJoined, setIsJoined] = useState(false);

  const { data: meeting } = useQuery({
    queryKey: ["meeting", meetingId],
    queryFn: async () => {
      const res = await api.get(`/meetings/bookings/${meetingId}`);
      return res.data;
    },
  });

  useEffect(() => {
    if (meeting?.googleMeetLink) {
      // Redirect to Google Meet if available
      window.location.href = meeting.googleMeetLink;
      return;
    }

    // For WebRTC meetings, request camera and microphone access
    const initializeMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);
        setIsJoined(true);
      } catch (error) {
        console.error("Error accessing media devices:", error);
        alert("Unable to access camera/microphone. Please check permissions.");
      }
    };

    if (meeting && !meeting.googleMeetLink) {
      initializeMedia();
    }

    return () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [meeting, meetingId]);

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  const leaveMeeting = () => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    router.push("/online-meetings");
  };

  if (!meeting) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p>Loading meeting details...</p>
        </div>
      </div>
    );
  }

  if (meeting.googleMeetLink) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p>Redirecting to Google Meet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navigation />
      <div className="flex flex-col h-[calc(100vh-64px)]">
        {/* Meeting Info Bar */}
        <div className="bg-gray-800 text-white p-4 flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">{meeting.title}</h1>
            <p className="text-sm text-gray-400">
              {new Date(meeting.startTime).toLocaleString()}
            </p>
          </div>
          <button
            onClick={leaveMeeting}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
            Leave Meeting
          </button>
        </div>

        {/* Video Area */}
        <div className="flex-1 flex items-center justify-center p-4">
          {localStream ? (
            <div className="relative w-full h-full max-w-4xl">
              <video
                ref={(video) => {
                  if (video && localStream) {
                    video.srcObject = localStream;
                    video.play();
                  }
                }}
                autoPlay
                muted={isMuted}
                className="w-full h-full object-cover rounded-lg bg-gray-800"
              />
              {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800 rounded-lg">
                  <div className="text-center text-white">
                    <VideoOff className="w-16 h-16 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Camera is off</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-white">
              <Video className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Initializing video...</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="bg-gray-800 p-4">
          <div className="flex justify-center gap-4">
            <button
              onClick={toggleMute}
              className={`p-4 rounded-full transition-colors ${
                isMuted ? "bg-red-600 hover:bg-red-700" : "bg-gray-700 hover:bg-gray-600"
              } text-white`}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <button
              onClick={toggleVideo}
              className={`p-4 rounded-full transition-colors ${
                isVideoOff ? "bg-red-600 hover:bg-red-700" : "bg-gray-700 hover:bg-gray-600"
              } text-white`}
            >
              {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </button>
            <button
              onClick={leaveMeeting}
              className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

