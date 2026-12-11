import { useEffect, useRef } from 'react'
import type { LocalVideoTrack, RemoteVideoTrack } from 'livekit-client'

export function CameraVideo({
  isLocal,
  track,
}: {
  isLocal: boolean
  track: LocalVideoTrack | RemoteVideoTrack
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = videoRef.current
    if (!element) return
    track.attach(element)
    return () => {
      track.detach(element)
      element.pause()
      element.srcObject = null
      element.removeAttribute('src')
      element.load()
    }
  }, [track])

  return (
    <video
      autoPlay
      className={isLocal ? 'is-local' : ''}
      muted
      playsInline
      ref={videoRef}
    />
  )
}
