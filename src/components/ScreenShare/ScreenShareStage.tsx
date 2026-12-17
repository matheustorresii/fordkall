import {
  useCallback,
  useEffect,
  useImperativeHandle,
  type Ref,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import type { LocalVideoTrack, RemoteVideoTrack } from 'livekit-client'
import { useParticipantVolume } from '../../hooks/useParticipantVolume'
import type {
  ContextMenuPoint,
  GalleryLayoutMode,
  ParticipantMedia,
  ScreenShareLive,
} from '../../types'
import { RemoteAudioRenderer } from '../AudioControls/RemoteAudioRenderer'
import { VolumeControl } from '../AudioControls/VolumeControl'
import { ParticipantGallery } from '../Participants/ParticipantGallery'
import { Icon } from '../ui/Icon'
import { setMediaSubscription } from '../../services/videoSuspension'
import { externalVideos } from '../../services/externalVideo'
import { StreamPopout } from '../../services/streamPopout'
import './ScreenShareStage.css'

const VideoRenderer = ({
  track,
  videoRef,
}: {
  track: LocalVideoTrack | RemoteVideoTrack
  videoRef: RefObject<HTMLVideoElement | null>
}) => {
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
  }, [track, videoRef])

  return <video autoPlay muted playsInline ref={videoRef} />
}

const GalleryStreamVideo = ({
  track,
}: {
  track: LocalVideoTrack | RemoteVideoTrack
}) => {
  const ref = useRef<HTMLVideoElement>(null)
  return <VideoRenderer track={track} videoRef={ref} />
}

const liveName = (live: ScreenShareLive) =>
  live.isLocal ? 'Sua tela' : `Tela de ${live.participantName}`

interface LiveControlsProps {
  live: ScreenShareLive
  deafened: boolean
  screenOutputId: string
  watching: boolean
  inline: HTMLElement | null
  floating: boolean
  onRestore: () => void
  onStop: () => void
  onClosePip: () => void
  menu: {
    point: ContextMenuPoint | null
    close: () => void
    actions: React.ReactNode
  } | null
}

/** One permanent audio output per live stream. Moving the controls never reattaches its track. */
const LiveAudioControls = ({
  live,
  deafened,
  screenOutputId,
  watching,
  inline,
  floating,
  onRestore,
  onStop,
  onClosePip,
  menu,
}: LiveControlsProps) => {
  const [volume, setVolume] = useParticipantVolume(
    live.participantIdentity,
    'screen',
  )
  const [mutedLocally, setMutedLocally] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const audioPublication = live.audioPublication
  const publication = live.videoPublication
  const menuOpen = !!menu
  useEffect(() => {
    if (!menuOpen) return
    const before = document.activeElement
    menuRef.current?.focus({ preventScroll: true })
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [menuOpen])
  useEffect(() => {
    // A presenter may add or replace audio after the viewer opted into the video.
    if (!audioPublication || !watching || live.isLocal) return
    if (!audioPublication.isDesired)
      setMediaSubscription(audioPublication, true)
    return () => {
      if (audioPublication.isDesired)
        setMediaSubscription(audioPublication, false)
    }
  }, [audioPublication, watching, live.isLocal])
  useEffect(() => {
    if (!floating) return
    return externalVideos.register(publication, () => !document.hidden)
  }, [floating, publication])
  const volumeControl =
    live.isLocal || !live.hasAudio ? (
      <span className="stream-audio-label">
        <Icon name={live.hasAudio ? 'audio' : 'volumeOff'} />
        {live.hasAudio ? 'Áudio compartilhado' : 'Sem áudio da tela'}
      </span>
    ) : (
      <VolumeControl
        label={`Volume da transmissão de ${live.participantName}`}
        muted={mutedLocally || live.muted || deafened || volume === 0}
        disabled={deafened || live.muted}
        onChange={(value) => {
          setVolume(value)
          if (value > 0) setMutedLocally(false)
        }}
        onMuteToggle={() => {
          if (volume === 0) {
            setVolume(1)
            setMutedLocally(false)
          } else setMutedLocally((value) => !value)
        }}
        value={volume}
      />
    )
  return (
    <>
      {!live.isLocal && watching && (
        <RemoteAudioRenderer
          deafened={deafened}
          muted={mutedLocally || live.muted}
          outputDeviceId={screenOutputId}
          track={live.audioTrack}
          volume={volume}
        />
      )}
      {inline && watching && createPortal(volumeControl, inline)}
      {floating &&
        watching &&
        createPortal(
          <section
            className="stream-float"
            aria-label={liveName(live) + ' em janela flutuante'}
          >
            {live.videoTrack ? (
              <GalleryStreamVideo track={live.videoTrack} />
            ) : (
              <span role="status">Reconectando…</span>
            )}
            <div>
              <button
                type="button"
                className="stream-float__title"
                onClick={onRestore}
                aria-label="Voltar à transmissão"
              >
                <Icon name="expand" />
                <span>{liveName(live)}</span>
              </button>
              {!live.isLocal && (
                <button
                  type="button"
                  onClick={onStop}
                  title="Parar de ver só pra mim"
                  aria-label="Parar de ver só pra mim"
                >
                  <Icon name="eyeOff" />
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar PiP"
                onClick={onClosePip}
              >
                <Icon name="x" />
              </button>
            </div>
            {volumeControl}
          </section>,
          document.body,
        )}
      {menu &&
        createPortal(
          <>
            <button
              type="button"
              tabIndex={-1}
              className="context-menu-backdrop"
              aria-label="Fechar controles"
              onClick={menu.close}
            />
            <div
              ref={menuRef}
              className="context-menu live-controls-popover"
              role="dialog"
              tabIndex={-1}
              aria-label="Controles da transmissão"
              onKeyDown={(event) => {
                if (event.key === 'Escape') menu.close()
              }}
              onContextMenu={(event) => event.preventDefault()}
              style={
                menu.point
                  ? { left: menu.point.x, right: 'auto', top: menu.point.y }
                  : undefined
              }
            >
              <header>
                <strong>{liveName(live)}</strong>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Fechar controles da transmissão"
                  onClick={menu.close}
                >
                  <Icon name="x" />
                </button>
              </header>
              {live.isLocal ? (
                <p>
                  {live.hasAudio
                    ? 'Áudio da sua tela no ar com proteção contra retorno.'
                    : 'Você está transmitindo sem áudio da tela.'}
                </p>
              ) : !watching ? (
                <p>Você não está recebendo o áudio ou o vídeo desta tela.</p>
              ) : (
                <div className="live-controls-popover__section">
                  {live.hasAudio && (
                    <small>
                      {deafened
                        ? 'Som da call desativado'
                        : 'Meu volume · independente da voz'}
                    </small>
                  )}
                  {volumeControl}
                </div>
              )}
              <div className="live-controls-popover__actions">
                {menu.actions}
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  )
}

export interface ScreenShareHandle {
  watch: (id: string) => void
}
interface ScreenShareStageProps {
  lives: ScreenShareLive[]
  participants: ParticipantMedia[]
  activeSpeakerIds: Set<string>
  deafened: boolean
  screenOutputId: string
  galleryLayout: GalleryLayoutMode
  onParticipantMenu: (participantId: string, point: ContextMenuPoint) => void
  visible?: boolean
  ref?: Ref<ScreenShareHandle>
  onRestore?: () => void
  onStopSharing?: () => void
}

export const ScreenShareStage = ({
  lives,
  participants,
  activeSpeakerIds,
  deafened,
  screenOutputId,
  galleryLayout,
  onParticipantMenu,
  visible = true,
  ref,
  onRestore,
  onStopSharing,
}: ScreenShareStageProps) => {
  const [selectedId, setSelectedId] = useState('')
  const [focus, setFocus] = useState('')
  const [menuId, setMenuId] = useState('')
  const [inlineTarget, setInlineTarget] = useState<HTMLDivElement | null>(null)
  const [fullscreenTarget, setFullscreenTarget] =
    useState<HTMLDivElement | null>(null)
  const [floating, setFloating] = useState(false)
  const [intent, setIntent] = useState(() => new Map<string, boolean>())
  const [controlsPoint, setControlsPoint] = useState<ContextMenuPoint | null>(
    null,
  )
  const fullscreenRef = useRef<HTMLDivElement>(null)
  const fullscreenExitRef = useRef<HTMLDivElement>(null)
  const fullscreenHideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const videoRef = useRef<HTMLVideoElement>(null)
  const popoutRef = useRef<StreamPopout | null>(null)
  const [pipActive, setPipActive] = useState(false)
  const [popoutActive, setPopoutActive] = useState(false)
  const [fullscreenActive, setFullscreenActive] = useState(false)
  const [stageError, setStageError] = useState('')

  const openControlsAt = (id: string, x: number, y: number) => {
    const menuWidth = 328
    const menuHeight = 284
    const dockClearance = window.innerWidth > 720 ? 96 : 76
    setControlsPoint({
      x: Math.max(8, Math.min(x, window.innerWidth - menuWidth - 8)),
      y: Math.max(
        8,
        Math.min(y, window.innerHeight - menuHeight - dockClearance),
      ),
    })
    setMenuId(id)
  }

  const pipSupported =
    typeof document !== 'undefined' &&
    document.pictureInPictureEnabled &&
    'requestPictureInPicture' in HTMLVideoElement.prototype

  useEffect(() => {
    const currentIds = new Set(lives.map((live) => live.id))
    if ([...intent.keys()].some((id) => !currentIds.has(id)))
      setIntent(new Map([...intent].filter(([id]) => currentIds.has(id))))
    if (menuId && (!visible || !currentIds.has(menuId))) setMenuId('')
    if (selectedId && !currentIds.has(selectedId)) {
      setStageError('')
      setSelectedId('')
      setFocus('')
    }
  }, [lives, selectedId, visible, menuId, intent])

  const selectedLive = lives.find((live) => live.id === selectedId)
  const watching = (live: ScreenShareLive) =>
    live.isLocal || (intent.get(live.id) ?? live.subscribed)
  const watchingSelectedLive = selectedLive && watching(selectedLive)
  const showingScreen = !!selectedLive && focus === 'screen:' + selectedLive.id
  const keepStage = (showingScreen && visible) || pipActive

  const closePopout = useCallback((shouldCloseWindow = true) => {
    const popout = popoutRef.current
    popoutRef.current = null
    popout?.dispose(shouldCloseWindow)
    setPopoutActive(false)
  }, [])

  useEffect(() => {
    const popout = popoutRef.current
    if (!popout || !selectedLive) return
    try {
      popout.setName(selectedLive.participantName)
      popout.setPublication(selectedLive.videoPublication)
      popout.setTrack(selectedLive.videoTrack)
    } catch {
      closePopout()
      setStageError(
        'Não foi possível retomar o vídeo da janela separada. Abra a janela novamente.',
      )
    }
  }, [
    selectedLive?.videoTrack,
    selectedLive?.videoPublication,
    selectedLive?.participantName,
    popoutActive,
    closePopout,
  ])

  const showFullscreenExit = useCallback(() => {
    if (document.fullscreenElement !== fullscreenRef.current) return
    fullscreenExitRef.current?.classList.add('is-visible')
    clearTimeout(fullscreenHideTimer.current)
    fullscreenHideTimer.current = setTimeout(
      () => fullscreenExitRef.current?.classList.remove('is-visible'),
      1800,
    )
  }, [])

  const exitPip = () => {
    setFloating(false)
    if (
      videoRef.current &&
      document.pictureInPictureElement === videoRef.current
    )
      void document.exitPictureInPicture().catch(() => undefined)
    setPipActive(false)
  }
  const closeViews = () => {
    exitPip()
    closePopout()
    if (
      fullscreenRef.current &&
      document.fullscreenElement === fullscreenRef.current
    )
      void document.exitFullscreen().catch(() => undefined)
  }
  const subscribe = (live: ScreenShareLive, enabled: boolean) => {
    if (live.isLocal) return
    setIntent((previous) => new Map(previous).set(live.id, enabled))
    setMediaSubscription(live.videoPublication, enabled)
    setMediaSubscription(live.audioPublication, enabled)
  }
  const watch = (live: ScreenShareLive) => {
    if (live.id !== selectedId) closeViews()
    if (!watching(live)) subscribe(live, true)
    setMenuId('')
    setStageError('')
    setSelectedId(live.id)
    setFocus('screen:' + live.id)
    if (!visible) onRestore?.()
  }
  useImperativeHandle(ref, () => ({
    watch(id) {
      const live = lives.find((live) => live.id === id)
      if (live) watch(live)
    },
  }))
  const stopWatching = (live: ScreenShareLive) => {
    setMenuId('')
    if (live.isLocal) {
      if (fullscreenActive) {
        void document
          .exitFullscreen()
          .then(onStopSharing)
          .catch(() =>
            setStageError('Saia da tela cheia para encerrar a transmissão.'),
          )
      } else onStopSharing?.()
      return
    }
    if (live.id === selectedId) {
      closeViews()
      setStageError('')
    }
    subscribe(live, false)
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video) {
      setPipActive(false)
      return
    }
    const handleEnter = () => setPipActive(true)
    const handleLeave = () => setPipActive(false)
    video.addEventListener('enterpictureinpicture', handleEnter)
    video.addEventListener('leavepictureinpicture', handleLeave)
    return () => {
      video.removeEventListener('enterpictureinpicture', handleEnter)
      video.removeEventListener('leavepictureinpicture', handleLeave)
    }
  }, [
    selectedLive?.id,
    !!selectedLive?.videoTrack,
    keepStage,
    watchingSelectedLive,
  ])

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = Boolean(
        fullscreenRef.current &&
          document.fullscreenElement === fullscreenRef.current,
      )
      setFullscreenActive(active)
      setMenuId('')
      if (active) showFullscreenExit()
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    handleFullscreenChange()
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      clearTimeout(fullscreenHideTimer.current)
    }
  }, [showFullscreenExit])

  useEffect(
    () => () => {
      closePopout()
      setPipActive(false)
      setFloating(false)
    },
    [closePopout, selectedLive?.id],
  )

  const togglePictureInPicture = async () => {
    const video = videoRef.current
    if (!video) return
    if (floating) {
      setFloating(false)
      return
    }
    if (!pipSupported) {
      setFloating(true)
      return
    }
    try {
      if (document.pictureInPictureElement === video)
        await document.exitPictureInPicture()
      else await video.requestPictureInPicture()
    } catch {
      if (videoRef.current === video) {
        setPipActive(false)
        setFloating(true)
      }
    }
  }

  const toggleFullscreen = async () => {
    setMenuId('')
    try {
      if (
        document.fullscreenElement === fullscreenRef.current &&
        document.fullscreenElement
      )
        await document.exitFullscreen()
      else if (fullscreenRef.current?.requestFullscreen)
        await fullscreenRef.current.requestFullscreen({ navigationUI: 'hide' })
      else {
        const video = videoRef.current as HTMLVideoElement & {
          webkitEnterFullscreen?: () => void
        }
        if (!video?.webkitEnterFullscreen) throw Error('Fullscreen unavailable')
        video.webkitEnterFullscreen()
      }
      setStageError('')
    } catch {
      setStageError('O navegador não conseguiu alterar o modo de tela cheia.')
    }
  }

  const togglePopout = () => {
    if (!selectedLive?.videoTrack) return
    if (popoutRef.current && !popoutRef.current.window.closed) {
      closePopout()
      return
    }

    const popup = window.open(
      '',
      `ford-kall-stream-${selectedLive.id}`,
      'popup=yes,width=1120,height=720,resizable=yes,scrollbars=no',
    )
    if (!popup) {
      setStageError(
        'O navegador bloqueou a janela da transmissão. Libere pop-ups para este site e tente novamente.',
      )
      return
    }

    try {
      const popout = new StreamPopout(
        popup,
        document,
        selectedLive.participantName,
        selectedLive.videoPublication,
        () => closePopout(false),
      )
      popoutRef.current = popout
      popout.setTrack(selectedLive.videoTrack)
      popup.focus()
      setPopoutActive(true)
      setStageError('')
    } catch {
      closePopout()
      setStageError(
        'Não foi possível mover a transmissão para uma janela separada.',
      )
    }
  }

  const displayActions = (
    <>
      <button
        type="button"
        aria-label={
          pipActive || floating ? 'Fechar PiP' : 'PiP · Abrir janela flutuante'
        }
        title={pipActive || floating ? 'Fechar PiP' : 'Abrir janela flutuante'}
        onClick={() => {
          setMenuId('')
          void togglePictureInPicture()
        }}
      >
        <Icon name="pip" />
        <span>{pipActive || floating ? 'Fechar PiP' : 'PiP'}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setMenuId('')
          togglePopout()
        }}
        title={popoutActive ? 'Fechar janela' : 'Janela separada'}
        aria-label={popoutActive ? 'Fechar janela' : 'Janela separada'}
      >
        <Icon name="popout" />
        <span>{popoutActive ? 'Fechar janela' : 'Janela separada'}</span>
      </button>
      <button
        type="button"
        aria-label={fullscreenActive ? 'Sair da tela cheia' : 'Tela cheia'}
        title={fullscreenActive ? 'Sair da tela cheia' : 'Tela cheia'}
        onClick={() => void toggleFullscreen()}
      >
        <Icon name={fullscreenActive ? 'collapse' : 'expand'} />
        <span>{fullscreenActive ? 'Sair da tela cheia' : 'Tela cheia'}</span>
      </button>
    </>
  )
  const stopButton = (live: ScreenShareLive) =>
    live.isLocal && !onStopSharing ? null : (
      <button
        className="stream-stop"
        type="button"
        title={
          live.isLocal
            ? 'Encerrar minha transmissão para todos'
            : 'Desconectar o vídeo e áudio desta tela só para mim'
        }
        onClick={() => stopWatching(live)}
      >
        <Icon name={live.isLocal ? 'screen' : 'eyeOff'} />
        <span>
          {live.isLocal
            ? 'Encerrar minha transmissão'
            : 'Parar de ver só pra mim'}
        </span>
      </button>
    )
  const restore = (live: ScreenShareLive) => {
    exitPip()
    watch(live)
  }
  const activeLive = watchingSelectedLive
    ? selectedLive
    : lives.find((live) => !live.isLocal && watching(live))
  // Keep audio and the exact native PiP element mounted even while a game replaces the stage.
  return (
    <>
      {lives.map((live) => {
        const selected = live.id === selectedId
        const focused = selected && showingScreen && visible
        return (
          <LiveAudioControls
            key={live.id}
            live={live}
            watching={watching(live)}
            deafened={deafened}
            screenOutputId={screenOutputId}
            inline={
              focused
                ? fullscreenActive
                  ? fullscreenTarget
                  : inlineTarget
                : null
            }
            floating={selected && floating}
            onClosePip={exitPip}
            onRestore={() => restore(live)}
            onStop={() => stopWatching(live)}
            menu={
              visible && live.id === menuId
                ? {
                    close: () => setMenuId(''),
                    point: controlsPoint,
                    actions: (
                      <>
                        {focused &&
                          watching(live) &&
                          live.videoTrack &&
                          displayActions}
                        {!focused && (
                          <button type="button" onClick={() => watch(live)}>
                            <Icon name="play" />
                            <span>
                              {live.isLocal
                                ? 'Ver minha tela'
                                : watching(live)
                                  ? 'Ampliar tela'
                                  : 'Assistir à tela'}
                            </span>
                          </button>
                        )}
                        {watching(live)
                          ? stopButton(live)
                          : focused && (
                              <button type="button" onClick={() => watch(live)}>
                                <Icon name="eye" />
                                Voltar a assistir
                              </button>
                            )}
                      </>
                    ),
                  }
                : null
            }
          />
        )
      })}
      {!visible &&
        activeLive &&
        onRestore &&
        !floating &&
        createPortal(
          <div className="stream-return">
            <button
              type="button"
              onClick={() => restore(activeLive)}
              title="Voltar à transmissão"
            >
              <Icon name="screen" />
              <span>{liveName(activeLive)}</span>
            </button>
            {!activeLive.isLocal && (
              <button
                type="button"
                onClick={() => stopWatching(activeLive)}
                aria-label="Parar de ver só pra mim"
                title="Parar de ver só pra mim"
              >
                <Icon name="x" />
              </button>
            )}
          </div>,
          document.body,
        )}
      {visible && !showingScreen && (
        <div className="media-gallery">
          {focus && (
            <button
              className="media-gallery__back"
              type="button"
              onClick={() => setFocus('')}
            >
              <Icon name="layout" />
              Voltar à grade
            </button>
          )}
          <ParticipantGallery
            activeSpeakerIds={activeSpeakerIds}
            layoutMode={galleryLayout}
            onParticipantMenu={onParticipantMenu}
            participants={participants}
            focusedId={focus.startsWith('person:') ? focus.slice(7) : ''}
            onFocus={(id) => setFocus(id ? 'person:' + id : '')}
          >
            {lives.map((live) => {
              const label = live.isLocal
                ? 'Ver minha tela'
                : watching(live)
                  ? 'Ampliar tela'
                  : intent.has(live.id)
                    ? 'Voltar a assistir'
                    : 'Assistir à tela'
              return (
                <div
                  key={live.id}
                  className="gallery-person gallery-live"
                  onContextMenu={(event) => {
                    event.preventDefault()
                    openControlsAt(live.id, event.clientX, event.clientY)
                  }}
                >
                  <button
                    className="gallery-live__view"
                    type="button"
                    aria-label={`${label} · ${live.participantName}`}
                    onClick={() => watch(live)}
                  >
                    {watching(live) &&
                    live.videoTrack &&
                    !(selectedId === live.id && pipActive) ? (
                      <GalleryStreamVideo track={live.videoTrack} />
                    ) : (
                      <span className="gallery-live__placeholder">
                        <Icon name="screen" />
                        <strong>{liveName(live)}</strong>
                        <span className="gallery-live__action">
                          <Icon name="play" />
                          {label}
                        </span>
                      </span>
                    )}
                    <span className="gallery-person__meta">
                      <strong>{liveName(live)}</strong>
                      <span className="live-badge">Ao vivo</span>
                    </span>
                  </button>
                  <button
                    aria-label={`Controles da transmissão de ${live.participantName}`}
                    className="gallery-person__menu"
                    type="button"
                    onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      openControlsAt(live.id, rect.right, rect.bottom)
                    }}
                  >
                    <Icon name="controls" />
                  </button>
                </div>
              )
            })}
          </ParticipantGallery>
        </div>
      )}
      {selectedLive && keepStage && (
        <section className="stream-stage" hidden={!visible || !showingScreen}>
          <div className="stream-stage__topbar">
            <button
              type="button"
              className="media-gallery__back"
              aria-label="Voltar à grade"
              onClick={() => setFocus('')}
            >
              <Icon name="layout" />
              <span>Voltar à grade</span>
            </button>
            <div className="stream-stage__identity">
              <strong>{liveName(selectedLive)}</strong>
              <span className="live-badge">
                <i /> Ao vivo
              </span>
            </div>
            <button
              type="button"
              aria-expanded={menuId === selectedId}
              aria-label="Abrir controles da transmissão"
              title="Controles da transmissão"
              className="icon-button"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                openControlsAt(selectedId, rect.right, rect.bottom + 4)
              }}
            >
              <Icon name="controls" />
            </button>
          </div>
          {stageError && (
            <div className="stream-stage__message" role="alert">
              <Icon name="warning" />
              <span>{stageError}</span>
              <button
                aria-label="Fechar aviso"
                type="button"
                onClick={() => setStageError('')}
              >
                <Icon name="x" />
              </button>
            </div>
          )}
          {lives.length > 1 && (
            <div className="live-switcher" aria-label="Escolher transmissão">
              {lives.map((live) => (
                <button
                  key={live.id}
                  className={live.id === selectedId ? 'is-active' : ''}
                  aria-pressed={live.id === selectedId}
                  onClick={() => watch(live)}
                  type="button"
                >
                  <i />
                  {liveName(live)}
                  {!watching(live) ? ' · Assistir' : ''}
                </button>
              ))}
            </div>
          )}
          <div className="stream-stage__content">
            <div className="stream-projector">
              <div
                className="stream-stage__video"
                ref={fullscreenRef}
                onPointerMove={showFullscreenExit}
                onPointerDown={showFullscreenExit}
                onDoubleClick={(event) => {
                  if (event.target === videoRef.current) void toggleFullscreen()
                }}
                onContextMenu={(event) => {
                  event.preventDefault()
                  if (!fullscreenActive)
                    openControlsAt(selectedId, event.clientX, event.clientY)
                }}
              >
                {watchingSelectedLive && selectedLive.videoTrack ? (
                  <VideoRenderer
                    track={selectedLive.videoTrack}
                    videoRef={videoRef}
                  />
                ) : watchingSelectedLive ? (
                  <div
                    className="stream-stage__subscription-state"
                    role="status"
                  >
                    <span className="spinner" />
                    <strong>Conectando à transmissão…</strong>
                  </div>
                ) : (
                  <div className="stream-stage__subscription-state stream-stage__subscription-state--paused">
                    <span>
                      <Icon name="eyeOff" />
                    </span>
                    <strong>Você parou de assistir</strong>
                    <small>
                      A transmissão continua para a turma. Você continua na
                      call.
                    </small>
                    <button type="button" onClick={() => watch(selectedLive)}>
                      <Icon name="play" />
                      Voltar a assistir
                    </button>
                  </div>
                )}
                <div className="stream-fullscreen-exit" ref={fullscreenExitRef}>
                  <div ref={setFullscreenTarget} className="stream-level" />
                  {stopButton(selectedLive)}
                  <button
                    type="button"
                    aria-label="Sair da tela cheia"
                    title="Sair da tela cheia · Esc"
                    onClick={() => void toggleFullscreen()}
                  >
                    <Icon name="collapse" />
                  </button>
                </div>
              </div>
              {watchingSelectedLive && (
                <div className="stream-tools">
                  <div ref={setInlineTarget} className="stream-level" />
                  {selectedLive.videoTrack && displayActions}
                  {stopButton(selectedLive)}
                </div>
              )}
            </div>
            {visible && showingScreen && (
              <ParticipantGallery
                compact
                activeSpeakerIds={activeSpeakerIds}
                onParticipantMenu={onParticipantMenu}
                participants={participants}
                onFocus={(id) => setFocus(id ? 'person:' + id : '')}
              />
            )}
          </div>
        </section>
      )}
    </>
  )
}
