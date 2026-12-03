import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BatteryFull, Bell, Bluetooth, Calculator, Check, ChevronLeft, ChevronRight,
  FileAudio, FileImage, FileText, Folder, Grid2X2, HardDrive, Headphones,
  Home, Image as ImageIcon, Maximize2, Minus, Moon, Music2, Pause, Play,
  Plus, Power, Search, Settings, SkipBack, SkipForward, SlidersHorizontal,
  Sparkles, Sun, Volume2, Wifi, X,
} from "lucide-react";

type AppId = "music" | "explorer" | "settings" | "gallery" | "calculator" | "about";
type WindowState = { id: AppId; title: string; minimized: boolean; maximized: boolean; z: number };
type Track = { name: string; url: string; duration?: string; file?: File };

const appMeta: Record<AppId, { title: string; subtitle: string }> = {
  music: { title: "Mochy Music", subtitle: "Your sound, your space" },
  explorer: { title: "File Explorer", subtitle: "Browse your workspace" },
  settings: { title: "Settings", subtitle: "Make Mochy yours" },
  gallery: { title: "Gallery", subtitle: "Your visual collection" },
  calculator: { title: "Calculator", subtitle: "A little everyday math" },
  about: { title: "About Mochy", subtitle: "A desktop experiment" },
};

const initialTracks: Track[] = [
  { name: "Midnight City", url: "https://cdn.pixabay.com/download/audio/2022/10/25/audio_946a2f0d5f.mp3?filename=ambient-piano-logo-112194.mp3", duration: "Demo audio" },
  { name: "Soft Focus", url: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_783b7c4d2a.mp3?filename=ambient-background-amp-110397.mp3", duration: "Demo audio" },
];

const appIcons: Record<AppId, typeof Music2> = {
  music: Music2, explorer: Folder, settings: Settings, gallery: ImageIcon, calculator: Calculator, about: Sparkles,
};

function readSetting(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

export default function App() {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [active, setActive] = useState<AppId | null>(null);
  const [zCounter, setZCounter] = useState(1);
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [clock, setClock] = useState(new Date());
  const [wallpaper, setWallpaper] = useState(readSetting("mochy-wallpaper", "aurora"));
  const [accent, setAccent] = useState(readSetting("mochy-accent", "#83aaff"));
  const [dark, setDark] = useState(readSetting("mochy-dark", "true") === "true");
  const [touchMode, setTouchMode] = useState(readSetting("mochy-touch", "true") === "true");
  const [tracks, setTracks] = useState<Track[]>(initialTracks);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(72);
  const [calc, setCalc] = useState("0");
  const [explorerTab, setExplorerTab] = useState("Home");
  const [galleryItems, setGalleryItems] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { localStorage.setItem("mochy-wallpaper", wallpaper); }, [wallpaper]);
  useEffect(() => { localStorage.setItem("mochy-accent", accent); }, [accent]);
  useEffect(() => { localStorage.setItem("mochy-dark", String(dark)); }, [dark]);
  useEffect(() => { localStorage.setItem("mochy-touch", String(touchMode)); }, [touchMode]);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume / 100;
    if (playing) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [playing, trackIndex, volume]);

  const currentTrack = tracks[trackIndex];
  const filteredApps = useMemo(() => (Object.keys(appMeta) as AppId[]).filter((id) =>
    appMeta[id].title.toLowerCase().includes(search.toLowerCase())), [search]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }
  function openApp(id: AppId) {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setWindows((old) => {
      const existing = old.find((w) => w.id === id);
      if (existing) return old.map((w) => w.id === id ? { ...w, minimized: false, z: nextZ } : w);
      return [...old, { id, title: appMeta[id].title, minimized: false, maximized: false, z: nextZ }];
    });
    setActive(id);
    setStartOpen(false);
    setQuickOpen(false);
    setNoticeOpen(false);
  }
  function focusWindow(id: AppId) {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setWindows((old) => old.map((w) => w.id === id ? { ...w, minimized: false, z: nextZ } : w));
    setActive(id);
  }
  function toggleMaximize(id: AppId) {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setWindows((old) => old.map((w) => w.id === id ? { ...w, maximized: !w.maximized, z: nextZ } : w));
    setActive(id);
  }
  function closeWindow(id: AppId) {
    setWindows((old) => old.filter((w) => w.id !== id));
    setActive((old) => old === id ? null : old);
  }
  function minimizeWindow(id: AppId) {
    setWindows((old) => old.map((w) => w.id === id ? { ...w, minimized: true } : w));
    setActive((old) => old === id ? null : old);
  }
  function addFiles(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files);
    const audioFiles = incoming.filter((file) => file.type.startsWith("audio/"));
    const imageFiles = incoming.filter((file) => file.type.startsWith("image/"));
    if (audioFiles.length) {
      const additions = audioFiles.map((file) => ({ name: file.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(file), file }));
      setTracks((old) => [...old.filter((track) => !track.file), ...additions]);
      setTrackIndex(tracks.filter((track) => !track.file).length);
      notify(`Added ${audioFiles.length} audio file(s)`);
    }
    if (imageFiles.length) {
      setGalleryItems((old) => [...old, ...imageFiles.map((file) => URL.createObjectURL(file))]);
      notify(`Added ${imageFiles.length} image(s) to Gallery`);
    }
  }

  const visibleWindows = windows.filter((w) => !w.minimized);
  const formatTime = (date: Date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <main className={`desktop-shell ${dark ? "theme-dark" : "theme-light"} ${touchMode ? "touch-mode" : ""}`} style={{ "--accent": accent } as CSSProperties & { "--accent": string }}>
      <div className={`wallpaper wallpaper-${wallpaper}`} />
      <div className="desktop-topline">
        <div className="brand-mark"><span className="brand-orb"><Music2 size={17}/></span><span>mochy<span className="brand-light"> desktop</span></span></div>
        <div className="top-center"><span className="live-dot"/> SIMULATOR <span className="top-divider"/> TABLET MODE</div>
        <button className="top-action" onClick={() => setNoticeOpen(!noticeOpen)} aria-label="Notifications"><Bell size={16}/></button>
      </div>

      <section className="desktop-workspace" onPointerDown={() => { if (startOpen) setStartOpen(false); }}>
        <div className="desktop-shortcuts">
          {(["music", "explorer", "gallery", "settings"] as AppId[]).map((id) => {
            const Icon = appIcons[id];
            return <button className="desktop-shortcut" key={id} onClick={(e) => { e.stopPropagation(); openApp(id); }}>
              <span className={`shortcut-icon shortcut-${id}`}><Icon size={22}/></span><span>{appMeta[id].title}</span>
            </button>;
          })}
        </div>

        <AnimatePresence>
          {visibleWindows.map((win) => {
            const Icon = appIcons[win.id];
            return <motion.section key={win.id} drag dragMomentum={false}
              className={`app-window ${active === win.id ? "window-active" : ""} ${win.maximized ? "is-maximized" : ""} window-${win.id}`}
              style={{ zIndex: win.z }} initial={{ opacity: 0, scale: .94, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .96, y: 16 }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              onPointerDown={() => focusWindow(win.id)}>
              <header className="window-titlebar">
                <div className="window-title"><span className={`window-app-icon icon-${win.id}`}><Icon size={15}/></span>{win.title}</div>
                <div className="window-controls">
                  <button onClick={(e) => { e.stopPropagation(); minimizeWindow(win.id); }} aria-label="Minimize"><Minus size={14}/></button>
                  <button onClick={(e) => { e.stopPropagation(); toggleMaximize(win.id); }} aria-label={win.maximized ? "Restore" : "Maximize"}><Maximize2 size={13}/></button>
                  <button className="close-control" onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }} aria-label="Close"><X size={14}/></button>
                </div>
              </header>
              <div className="window-content">
                {win.id === "music" && <MusicApp tracks={tracks} trackIndex={trackIndex} setTrackIndex={setTrackIndex} playing={playing} setPlaying={setPlaying} volume={volume} setVolume={setVolume} onImport={() => fileRef.current?.click()}/>}
                {win.id === "explorer" && <ExplorerApp tab={explorerTab} setTab={setExplorerTab} onImport={() => fileRef.current?.click()} tracks={tracks} galleryCount={galleryItems.length}/>}
                {win.id === "settings" && <SettingsApp wallpaper={wallpaper} setWallpaper={setWallpaper} accent={accent} setAccent={setAccent} dark={dark} setDark={setDark} touchMode={touchMode} setTouchMode={setTouchMode}/>}
                {win.id === "gallery" && <GalleryApp items={galleryItems} onImport={() => fileRef.current?.click()}/>}
                {win.id === "calculator" && <CalculatorApp value={calc} setValue={setCalc}/>}
                {win.id === "about" && <AboutApp/>}
              </div>
            </motion.section>;
          })}
        </AnimatePresence>

        <AnimatePresence>
          {startOpen && <motion.div className="start-panel glass-panel" initial={{ opacity: 0, y: 18, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} onPointerDown={(e) => e.stopPropagation()}>
            <div className="start-search"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search apps, settings and files"/></div>
            <div className="panel-heading"><span>All apps</span><span className="muted">Explore your workspace</span></div>
            <div className="start-app-grid">{filteredApps.map((id) => {
              const Icon = appIcons[id];
              return <button key={id} className="start-app" onClick={() => openApp(id)}><span className={`start-app-icon icon-${id}`}><Icon size={20}/></span><span>{appMeta[id].title}</span></button>;
            })}</div>
            <div className="start-footer"><div className="user-chip"><span className="avatar">M</span><span><b>Mochy User</b><small>Local session</small></span></div><button className="power-button" onClick={() => notify("This is a simulator — nothing will be shut down")}><Power size={17}/></button></div>
          </motion.div>}
        </AnimatePresence>

        <AnimatePresence>
          {quickOpen && <motion.aside className="quick-panel glass-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} onPointerDown={(e) => e.stopPropagation()}>
            <div className="quick-grid">
              <button className="quick-tile selected"><Wifi/><span>Wi-Fi</span><small>Connected</small></button>
              <button className="quick-tile"><Bluetooth/><span>Bluetooth</span><small>On</small></button>
              <button className="quick-tile selected" onClick={() => setDark(!dark)}>{dark ? <Moon/> : <Sun/>}<span>Appearance</span><small>{dark ? "Dark" : "Light"}</small></button>
              <button className="quick-tile" onClick={() => setTouchMode(!touchMode)}><SlidersHorizontal/><span>Touch mode</span><small>{touchMode ? "On" : "Off"}</small></button>
            </div>
            <div className="quick-volume"><Volume2 size={17}/><input type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))}/><b>{volume}%</b></div>
            <div className="quick-bottom"><span><BatteryFull size={16}/> Simulator power</span><button onClick={() => openApp("settings")}><Settings size={16}/></button></div>
          </motion.aside>}
        </AnimatePresence>

        <AnimatePresence>
          {noticeOpen && <motion.aside className="notification-panel glass-panel" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} onPointerDown={(e) => e.stopPropagation()}>
            <div className="panel-heading"><span>Notifications</span><button className="icon-button" onClick={() => setNoticeOpen(false)}><X size={16}/></button></div>
            <div className="notification-card"><span className="notification-icon"><Sparkles size={17}/></span><div><b>Welcome to Mochy Desktop</b><p>Your tablet workspace is ready to explore.</p><small>Just now</small></div></div>
            <div className="notification-card"><span className="notification-icon"><Music2 size={17}/></span><div><b>Your music lives here</b><p>Open Mochy Music to import audio from your device.</p><small>Just now</small></div></div>
          </motion.aside>}
        </AnimatePresence>
      </section>

      <footer className="taskbar">
        <button className={`taskbar-start ${startOpen ? "is-open" : ""}`} onClick={() => { setStartOpen(!startOpen); setQuickOpen(false); setNoticeOpen(false); }} aria-label="Start menu"><Grid2X2 size={19}/></button>
        <div className="taskbar-pinned">
          {(["music", "explorer", "settings"] as AppId[]).map((id) => {
            const Icon = appIcons[id];
            return <button key={id} className={`taskbar-app ${active === id ? "taskbar-active" : ""}`} onClick={() => windows.some((w) => w.id === id) ? focusWindow(id) : openApp(id)} title={appMeta[id].title}><Icon size={19}/>{windows.some((w) => w.id === id) && <i/>}</button>;
          })}
        </div>
        <div className="taskbar-spacer"/>
        <div className="taskbar-tray">
          <button className="tray-button" onClick={() => { setQuickOpen(!quickOpen); setStartOpen(false); setNoticeOpen(false); }} aria-label="Quick settings"><Wifi size={15}/><Volume2 size={15}/><BatteryFull size={16}/></button>
          <button className="clock-button" onClick={() => { setNoticeOpen(!noticeOpen); setQuickOpen(false); }}><span>{formatTime(clock)}</span><small>{clock.toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" })}</small></button>
        </div>
      </footer>
      <input ref={fileRef} type="file" accept="audio/*,image/*" multiple hidden onChange={(e) => addFiles(e.target.files)}/>
      <audio ref={audioRef} src={currentTrack?.url} onEnded={() => setTrackIndex((i) => (i + 1) % tracks.length)} onError={() => { setPlaying(false); notify("Demo audio source unavailable. Try importing a local file."); }}/>
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><Check size={16}/>{toast}</motion.div>}</AnimatePresence>
      <div className="workspace-hint"><span>16:10</span><span>MOCHY DESKTOP SIMULATOR</span></div>
    </main>
  );
}

function MusicApp({ tracks, trackIndex, setTrackIndex, playing, setPlaying, volume, setVolume, onImport }: {
  tracks: Track[]; trackIndex: number; setTrackIndex: (i: number) => void; playing: boolean; setPlaying: (v: boolean) => void; volume: number; setVolume: (v: number) => void; onImport: () => void;
}) {
  const track = tracks[trackIndex];
  return <div className="music-layout">
    <aside className="music-sidebar"><div className="music-brand"><span className="music-logo"><Music2 size={17}/></span><b>mochy</b></div><small className="eyebrow">LIBRARY</small><button className="music-nav active"><Home size={16}/> Home</button><button className="music-nav"><Music2 size={16}/> Songs</button><button className="music-nav"><Folder size={16}/> Playlists</button><button className="music-nav"><Headphones size={16}/> Artists</button><div className="sidebar-bottom"><span className="online-dot"/> Local library</div></aside>
    <section className="music-main">
      <div className="music-top"><div><span className="eyebrow">YOUR PERSONAL SOUNDTRACK</span><h2>Good music.<br/><em>Good moments.</em></h2><p>A little space for the songs you love.</p></div><div className="music-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><Music2 size={46}/><span>MOCHY</span></div></div>
      <div className="music-section-title"><div><h3>Made for your space</h3><p>Pick up where your mood takes you.</p></div><button className="soft-button" onClick={onImport}><Plus size={15}/> Import music</button></div>
      <div className="track-list">{tracks.map((item, index) => <button key={item.name + index} className={`track-row ${index === trackIndex ? "track-selected" : ""}`} onClick={() => { setTrackIndex(index); setPlaying(true); }}><span className="track-cover"><Music2 size={17}/></span><span className="track-info"><b>{item.name}</b><small>{item.file ? "On this device" : "Mochy demo"}</small></span><span className="track-duration">{item.duration ?? "Local file"}</span><span className="track-play">{index === trackIndex && playing ? <Pause size={15}/> : <Play size={15}/>}</span></button>)}</div>
      <div className="player-bar"><button onClick={() => setTrackIndex((trackIndex - 1 + tracks.length) % tracks.length)} aria-label="Previous"><SkipBack size={17}/></button><button className="play-main" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button><button onClick={() => setTrackIndex((trackIndex + 1) % tracks.length)} aria-label="Next"><SkipForward size={17}/></button><div className="now-playing"><b>{track?.name ?? "Nothing playing"}</b><small>{playing ? "Now playing" : "Ready when you are"}</small></div><Volume2 size={16}/><input aria-label="Volume" type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))}/></div>
    </section>
  </div>;
}

function ExplorerApp({ tab, setTab, onImport, tracks, galleryCount }: { tab: string; setTab: (v: string) => void; onImport: () => void; tracks: Track[]; galleryCount: number }) {
  const items = tab === "Music" ? tracks.map((t) => ({ name: t.name, type: "Audio file", icon: FileAudio })) : tab === "Pictures" ? Array.from({ length: galleryCount }, (_, i) => ({ name: `Image ${i + 1}`, type: "Image file", icon: FileImage })) : [{ name: "Music", type: `${tracks.length} items`, icon: FileAudio }, { name: "Pictures", type: `${galleryCount} items`, icon: FileImage }, { name: "Documents", type: "Empty folder", icon: FileText }];
  return <div className="explorer-layout"><aside className="explorer-sidebar">{["Home", "Music", "Pictures", "Documents", "Downloads"].map((item) => <button key={item} className={tab === item ? "selected" : ""} onClick={() => setTab(item)}>{item === "Home" ? <Home/> : item === "Music" ? <Music2/> : item === "Pictures" ? <ImageIcon/> : <Folder/>}{item}</button>)}</aside><section className="explorer-main"><div className="explorer-toolbar"><div className="breadcrumb"><ChevronLeft size={16}/><ChevronRight size={16}/><span>This device</span><b>/</b>{tab}</div><button className="soft-button" onClick={onImport}><Plus size={15}/> Add files</button></div><div className="explorer-heading"><h2>{tab}</h2><p>Your files stay in this browser session.</p></div><div className="file-grid">{items.map((item) => { const Icon = item.icon; return <div className="file-card" key={item.name}><span><Icon size={25}/></span><b>{item.name}</b><small>{item.type}</small></div>; })}</div><div className="storage-note"><HardDrive size={15}/> Browser storage · Local files are not uploaded to a server</div></section></div>;
}

function SettingsApp({ wallpaper, setWallpaper, accent, setAccent, dark, setDark, touchMode, setTouchMode }: {
  wallpaper: string; setWallpaper: (v: string) => void; accent: string; setAccent: (v: string) => void; dark: boolean; setDark: (v: boolean) => void; touchMode: boolean; setTouchMode: (v: boolean) => void;
}) {
  const colors = ["#83aaff", "#a78bfa", "#f0a47a", "#70c9b0", "#e58eb5"];
  return <div className="settings-layout"><aside className="settings-sidebar"><div className="settings-profile"><span className="avatar">M</span><span><b>Mochy User</b><small>Local profile</small></span></div>{["Personalization", "Display", "Accessibility", "About"].map((x) => <div className={x === "Personalization" ? "settings-nav active" : "settings-nav"} key={x}><Settings size={15}/>{x}</div>)}</aside><section className="settings-main"><span className="eyebrow">PERSONALIZATION</span><h2>Make it yours.</h2><p>Small details make a space feel like home.</p><div className="setting-card"><div><b>Choose your wallpaper</b><small>Change the mood of your desktop.</small></div><div className="wallpaper-options">{["aurora", "dusk", "ocean", "violet"].map((w) => <button key={w} className={`wallpaper-choice wallpaper-${w} ${wallpaper === w ? "chosen" : ""}`} onClick={() => setWallpaper(w)} aria-label={w}>{wallpaper === w && <Check size={17}/>}</button>)}</div></div><div className="setting-card"><div><b>Accent color</b><small>Used for highlights and active controls.</small></div><div className="color-options">{colors.map((c) => <button key={c} style={{ background: c }} className={accent === c ? "color-selected" : ""} onClick={() => setAccent(c)} aria-label={c}/>)}</div></div><div className="setting-card"><div><b>Dark appearance</b><small>Use a darker desktop palette.</small></div><button className={`toggle ${dark ? "on" : ""}`} onClick={() => setDark(!dark)}><i/></button></div><div className="setting-card"><div><b>Touch-friendly controls</b><small>Increase interactive target sizes.</small></div><button className={`toggle ${touchMode ? "on" : ""}`} onClick={() => setTouchMode(!touchMode)}><i/></button></div></section></div>;
}

function GalleryApp({ items, onImport }: { items: string[]; onImport: () => void }) {
  return <div className="gallery-layout"><div className="gallery-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2>Little moments.</h2><p>Images you choose to add to this browser.</p></div><button className="soft-button" onClick={onImport}><Plus size={15}/> Add images</button></div>{items.length ? <div className="gallery-grid">{items.map((src, i) => <img src={src} alt={`Imported image ${i + 1}`} key={src}/>)}</div> : <div className="empty-state"><span className="empty-icon"><ImageIcon size={28}/></span><h3>Your gallery is waiting</h3><p>Bring in a few images to make this space yours.</p><button className="primary-button" onClick={onImport}>Choose images</button></div>}</div>;
}

function CalculatorApp({ value, setValue }: { value: string; setValue: (v: string) => void }) {
  const buttons = ["AC", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "="];
  function press(key: string) {
    if (key === "AC") return setValue("0");
    if (key === "=") {
      try {
        const safe = value.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/[^0-9+*/().% -]/g, "");
        const result = Function(`"use strict"; return (${safe})`)();
        return setValue(Number.isFinite(result) ? String(Number(result.toFixed(8))) : "Error");
      } catch { return setValue("Error"); }
    }
    if (key === "±") return setValue(value.startsWith("-") ? value.slice(1) : "-" + value);
    if (key === "%") return setValue(String(Number(value) / 100));
    setValue(value === "0" || value === "Error" ? key : value + key);
  }
  return <div className="calculator-layout"><div className="calc-display"><small>MOCHY CALCULATOR</small><strong>{value}</strong></div><div className="calc-keys">{buttons.map((key) => <button key={key} className={`${["÷", "×", "−", "+"].includes(key) ? "operator" : ""} ${key === "=" ? "equals" : ""} ${key === "0" ? "zero" : ""}`} onClick={() => press(key)}>{key}</button>)}</div></div>;
}

function AboutApp() {
  return <div className="about-layout"><div className="about-logo"><Music2 size={34}/></div><span className="eyebrow">A SMALL DESKTOP EXPERIMENT</span><h2>Mochy Desktop</h2><p>A Windows-inspired browser workspace built around Mochy Music. Designed for landscape tablets, curious minds and little moments of focus.</p><div className="about-facts"><div><b>16:10</b><small>Workspace ratio</small></div><div><b>0.1.0</b><small>Simulator build</small></div><div><b>Local</b><small>Browser session</small></div></div><small className="about-credit">Mochy Music is open-source software by realidkroo. This simulator is a separate browser experience built alongside the Mochy project.</small><a href="https://github.com/realidkroo/mochy-music" target="_blank" rel="noreferrer">Original Mochy Music project <ChevronRight size={14}/></a></div>;
}
