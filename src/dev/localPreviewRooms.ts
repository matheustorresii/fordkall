import { LocalVideoTrack, RoomEvent, Track, type Room } from 'livekit-client'
import { PROFILE_METADATA_VERSION } from '../services/profile'
import type { SocialUser } from '../types/social'
import { createGameTestMesh } from './gameTestMesh'

type Listener = (...args: unknown[]) => void
type Publication = {
  source: Track.Source
  trackSid: string
  isMuted: boolean
  isDesired: boolean
  setSubscribed: (wanted: boolean) => void
  videoTrack?: LocalVideoTrack
  track?: LocalVideoTrack
}

function previewVideo(index: number, screen: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 360
  const ctx = canvas.getContext('2d')
  if (!ctx || !canvas.captureStream) return
  const stream = canvas.captureStream(1)
  const gradient = ctx.createLinearGradient(0, 0, 640, 360)
  gradient.addColorStop(0, screen ? '#18213c' : '#ffc97e')
  gradient.addColorStop(1, screen ? '#703b75' : '#f47b68')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 640, 360)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '148px system-ui'
  ctx.fillText(screen ? '🌙 🐈' : ['🐯', '🐼', '🦊', '🐨'][index % 4]!, 320, screen ? 165 : 180)
  if (screen) {
    ctx.font = 'bold 22px system-ui'
    ctx.fillStyle = '#fff'
    ctx.fillText('Transmissão simulada', 320, 295)
  }
  return new LocalVideoTrack(stream.getVideoTracks()[0]!, undefined, true)
}

export function createLocalPreviewRooms(profiles: SocialUser[]): {
  rooms: Room[]
  dispose: () => void
} {
  const mesh = createGameTestMesh('*', profiles.length, { ids: profiles.map((p) => p.id) })
  const { rooms } = mesh
  let disposed = false
  const cleanup: (() => void)[] = []
  const listeners = rooms.map(() => new Map<string, Set<Listener>>())
  const files = rooms.map(() => new Map<string, Listener>())

  rooms.forEach((room, i) => {
    const profile = profiles[i]!
    const person = room.localParticipant
    const events = listeners[i]!
    const originalOn = room.on.bind(room)
    const originalOff = room.off.bind(room)
    const register = room.registerTextStreamHandler.bind(room)
    const on = (event: string, fn: Listener) => {
      if (!events.has(event)) events.set(event, new Set())
      events.get(event)!.add(fn)
      return originalOn(event as RoomEvent, fn)
    }
    const off = (event: string, fn: Listener) => {
      events.get(event)?.delete(fn)
      return originalOff(event as RoomEvent, fn)
    }
    Object.assign(room, {
      state: 'connected',
      activeSpeakers: [],
      canPlaybackAudio: true,
      startAudio: async () => {},
      getActiveDevice: () => '',
      switchActiveDevice: async () => true,
      registerByteStreamHandler: (topic: string, fn: Listener) => files[i]!.set(topic, fn),
      unregisterByteStreamHandler: (topic: string) => files[i]!.delete(topic),
      registerTextStreamHandler: (topic: string, fn: Parameters<Room['registerTextStreamHandler']>[1]) =>
        register(topic, (reader, sender) => {
          Object.assign(reader, {
            readAll: async () => {
              let text = ''
              for await (const chunk of reader) text += chunk
              return text
            },
          })
          return fn(reader, sender)
        }),
      on,
      off,
      once(event: string, fn: Listener) {
        const wrapped: Listener = (...args) => {
          off(event, wrapped)
          fn(...args)
        }
        return on(event, wrapped)
      },
    })

    const all = new Map<Track.Source, Publication>()
    const audio = new Map<Track.Source, Publication>()
    const video = new Map<Track.Source, Publication>()
    const setSource = async (source: Track.Source, enabled: boolean) => {
      const current = all.get(source)
      if (disposed || Boolean(current) === enabled) return current
      const mic = source === Track.Source.Microphone
      const screen = source === Track.Source.ScreenShare
      const group = mic ? audio : video
      const videoTrack = !mic && enabled ? previewVideo(i, screen) : undefined
      const publication = current ?? {
        source,
        trackSid: profile.id + '-' + source,
        isMuted: false,
        isDesired: true,
        setSubscribed(wanted: boolean) {
          this.isDesired = wanted
        },
        track: videoTrack,
        videoTrack,
      }
      if (enabled) {
        all.set(source, publication)
        group.set(source, publication)
      } else {
        current?.track?.detach()
        current?.track?.stop()
        all.delete(source)
        group.delete(source)
      }
      Object.assign(person, {
        isMicrophoneEnabled: all.has(Track.Source.Microphone),
        isCameraEnabled: all.has(Track.Source.Camera),
        isScreenShareEnabled: all.has(Track.Source.ScreenShare),
      })
      listeners.forEach((handlers, j) => {
        const event =
          i === j
            ? enabled
              ? RoomEvent.LocalTrackPublished
              : RoomEvent.LocalTrackUnpublished
            : enabled
              ? RoomEvent.TrackPublished
              : RoomEvent.TrackUnpublished
        handlers.get(event)?.forEach((fn) => fn(publication, person))
      })
      return enabled ? publication : undefined
    }
    Object.assign(person, {
      name: profile.displayName,
      metadata: JSON.stringify({ fordKallProfile: { ...profile, version: PROFILE_METADATA_VERSION } }),
      trackPublications: all,
      audioTrackPublications: audio,
      videoTrackPublications: video,
      getTrackPublication: (source: Track.Source) => all.get(source),
      isMicrophoneEnabled: false,
      isCameraEnabled: false,
      isScreenShareEnabled: false,
      setMicrophoneEnabled: (enabled: boolean) => setSource(Track.Source.Microphone, enabled),
      setCameraEnabled: (enabled: boolean) => setSource(Track.Source.Camera, enabled),
      setScreenShareEnabled: (enabled: boolean) => setSource(Track.Source.ScreenShare, enabled),
      sendFile: async (file: File, { topic }: { topic: string }) => {
        const info = { id: crypto.randomUUID(), name: file.name, size: file.size, mimeType: file.type }
        const reader = { info, readAll: async () => [new Uint8Array(await file.arrayBuffer())] }
        files.forEach((handlers, j) => {
          if (j !== i) handlers.get(topic)?.(reader, person)
        })
        return info
      },
    })
    cleanup.push(() => {
      events.forEach((fns, event) => fns.forEach((fn) => off(event, fn)))
      files[i]!.clear()
      all.forEach((pub) => {
        pub.track?.detach()
        pub.track?.stop()
      })
      all.clear()
      video.clear()
      audio.clear()
    })
  })

  return {
    rooms,
    dispose() {
      if (disposed) return
      disposed = true
      cleanup.forEach((run) => run())
      mesh.membership([])
      mesh.packets.length = 0
    },
  }
}
