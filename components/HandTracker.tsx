import React, { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { DetectionResult } from '../types';

interface HandTrackerProps {
  onLandmarksDetected: (result: DetectionResult | null) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onLandmarksDetected }) => {
  const webcamRef = useRef<Webcam>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  useEffect(() => {
    const loadHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });
        
        setIsLoaded(true);
      } catch (error) {
        console.error("Error loading MediaPipe HandLandmarker:", error);
      }
    };

    loadHandLandmarker();

    return () => {
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
  }, []);

  const predict = () => {
    if (
      handLandmarkerRef.current && 
      webcamRef.current && 
      webcamRef.current.video && 
      webcamRef.current.video.readyState === 4
    ) {
      const video = webcamRef.current.video;
      const startTimeMs = performance.now();
      const result = handLandmarkerRef.current.detectForVideo(video, startTimeMs);

      if (result.landmarks && result.landmarks.length > 0) {
        onLandmarksDetected({
          landmarks: result.landmarks,
          worldLandmarks: result.worldLandmarks
        });
      } else {
        onLandmarksDetected(null);
      }
    }
    requestRef.current = requestAnimationFrame(predict);
  };

  useEffect(() => {
    if (isLoaded) {
      requestRef.current = requestAnimationFrame(predict);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isLoaded, onLandmarksDetected]);

  return (
    <div className="absolute inset-0 pointer-events-none z-0">
      <Webcam
        ref={webcamRef}
        audio={false}
        width={1280}
        height={720}
        mirrored={true}
        screenshotFormat="image/jpeg"
        className="w-full h-full object-cover"
        videoConstraints={{
          width: 1280,
          height: 720,
          facingMode: "user"
        }}
      />
    </div>
  );
};

export default HandTracker;