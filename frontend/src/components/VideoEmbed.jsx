import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './VideoEmbed.css';

const VideoEmbed = ({ url, showThumbnail = true }) => {
  const [videoData, setVideoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (url) {
      fetchVideoThumbnail();
    }
  }, [url]);

  const fetchVideoThumbnail = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.post('/api/video/thumbnail', {
        videoUrl: url
      });

      setVideoData(response.data);
    } catch (err) {
      console.error('Error fetching video thumbnail:', err);
      setError('فشل تحميل معلومات الفيديو');
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = () => {
    setIsPlaying(true);
  };

  if (loading) {
    return (
      <div className="video-embed-loading">
        <div className="spinner"></div>
        <p>جاري تحميل الفيديو...</p>
      </div>
    );
  }

  if (error || !videoData) {
    return (
      <div className="video-embed-error">
        <p>{error || 'رابط فيديو غير صالح'}</p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          فتح الرابط
        </a>
      </div>
    );
  }

  // إذا كان المستخدم يريد تشغيل الفيديو
  if (isPlaying) {
    return (
      <div className="video-embed-container">
        <div className="video-embed-wrapper">
          <iframe
            src={`${videoData.embedUrl}?autoplay=1`}
            title={videoData.title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>
        {videoData.title && (
          <div className="video-embed-info">
            <h4>{videoData.title}</h4>
            <span className="video-provider">{videoData.provider}</span>
          </div>
        )}
      </div>
    );
  }

  // عرض الصورة المصغرة
  return (
    <div className="video-embed-container">
      <div className="video-embed-thumbnail" onClick={handlePlay}>
        <img src={videoData.thumbnailUrl} alt={videoData.title} />
        <div className="video-play-button">
          <svg viewBox="0 0 68 48" width="68" height="48">
            <path
              d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
              fill="#f00"
            ></path>
            <path d="M 45,24 27,14 27,34" fill="#fff"></path>
          </svg>
        </div>
        {videoData.duration && (
          <div className="video-duration">
            {formatDuration(videoData.duration)}
          </div>
        )}
      </div>
      {videoData.title && (
        <div className="video-embed-info">
          <h4>{videoData.title}</h4>
          <span className="video-provider">{videoData.provider}</span>
        </div>
      )}
    </div>
  );
};

// Helper function to format duration
const formatDuration = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export default VideoEmbed;
