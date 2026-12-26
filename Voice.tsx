import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, PhoneOff, MessageCircle, Send } from "lucide-react";
import { streamVoice, subscribeAudio } from "./client";

// Resample the capture device to fixed-rate 16 kHz mono packets of 100 ms.
const processor = `
class Capture extends AudioWorkletProcessor{
 constructor(){super();this.buf=new Int16Array(1600);this.i=0;this.phase=0;this.total=0;this.samples=0}
 process(inputs){
 const mono=inputs[0]?.[0]
 if(mono)for(const x of mono){
 this.total+=x;this.samples++;this.phase+=16000
 if(this.phase>=sampleRate){
 this.phase-=sampleRate
 this.buf[this.i++]=Math.round(Math.max(-1,Math.min(1,this.total/this.samples))*32767)
 this.total=0;this.samples=0
 if(this.i===1600){this.port.postMessage(this.buf.buffer);this.i=0}
 }
 }
 return true
 }
}
registerProcessor('voice-input',Capture)
`;
export function RoomTalk({ d, send, fail }) {
  const [open, setOpen] = useState(false),
    [mode, setMode] = useState("off"),
    [heard, setHeard] = useState<Record<number, number>>({});
  const media = useRef<MediaStream | null>(null),
    context = useRef<AudioContext | null>(null),
    serial = useRef(0);
  const state = useRef("off");
  const active = mode === "on" || mode === "mute";
  function change(m) {
    state.current = m;
    setMode(m);
  }
  function stop() {
    serial.current++;
    media.current?.getTracks().forEach((t) => t.stop());
    media.current = null;
    context.current?.close().catch(() => {});
    context.current = null;
    if (state.current !== "off") streamVoice(false);
    change("off");
  }
  useEffect(() => {
    if (d.disconnected) stop();
    const until = new Map<number, number>();
    const unsub = subscribeAudio((data: ArrayBuffer) => {
      const ctx = context.current;
      if (
        !ctx ||
        ctx.state === "closed" ||
        data.byteLength !== 3202 ||
        !["on", "mute"].includes(state.current)
      )
        return;
      const sender = new Uint8Array(data)[0],
        samples = new Int16Array(data, 2);
      const buffer = ctx.createBuffer(1, samples.length, 16000);
      const output = buffer.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < samples.length; i++) {
        output[i] = samples[i] / 32768;
        peak = Math.max(peak, Math.abs(output[i]));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      const at = Math.max(ctx.currentTime + 0.015, until.get(sender) || 0);
      if (at - ctx.currentTime > 0.45) return;
      src.start(at);
      until.set(sender, at + buffer.duration);
      if (peak > 0.025) setHeard((old) => ({ ...old, [sender]: Date.now() }));
    });
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      unsub();
      stop();
    };
  }, [d.room, d.disconnected]);
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia)
      return fail("Microphone needs HTTPS and browser permission.");
    const turn = ++serial.current;
    change("asking");
    try {
      const ctx = (context.current = new AudioContext());
      await ctx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (turn !== serial.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      media.current = stream;
      const url = URL.createObjectURL(
        new Blob([processor], { type: "text/javascript" }),
      );
      try {
        await ctx.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      if (turn !== serial.current) return;
      const node = new AudioWorkletNode(ctx, "voice-input");
      node.port.onmessage = (e) => {
        if (state.current === "on" && turn === serial.current)
          streamVoice(e.data);
      };
      ctx.createMediaStreamSource(stream).connect(node);
      node.connect(ctx.destination);
      stream.getAudioTracks()[0].onended = () => {
        if (turn === serial.current) stop();
      };
      change("on");
      streamVoice(true);
    } catch (e) {
      if (turn === serial.current) {
        stop();
        fail("Voice unavailable. Allow microphone access and try again.");
      }
    }
  }
  function mute() {
    const muted = mode === "on";
    media.current?.getTracks().forEach((t) => (t.enabled = !muted));
    change(muted ? "mute" : "on");
    streamVoice(true, muted);
  }
  const voices = d.voice || [];
  return (
    <section className="talk">
      <div className="row">
        {active ? (
          <>
            <button className={mode === "on" ? "liveMic" : ""} onClick={mute}>
              {mode === "on" ? <Mic /> : <MicOff />}
              {mode === "on" ? "Mute" : "Unmute"}
            </button>
            <button title="Leave voice" onClick={stop}>
              <PhoneOff />
            </button>
          </>
        ) : (
          <button
            disabled={d.disconnected}
            onClick={mode === "asking" ? stop : start}
          >
            <Mic />
            {mode === "asking" ? "Cancel" : "Join voice"}
          </button>
        )}
        <button className={open ? "on" : ""} onClick={() => setOpen(!open)}>
          <MessageCircle />
          Chat {d.game.chat.length || ""}
        </button>
      </div>
      {voices.some(Boolean) && (
        <div className="speakers">
          {voices.map((v, i) =>
            v ? (
              <span
                key={i}
                className={Date.now() - heard[i] < 650 ? "speaking" : ""}
              >
                {v === 2 ? "Muted · " : ""}
                {d.game.players[i]?.name}
              </span>
            ) : null,
          )}
        </div>
      )}
      {!open && d.game.chat.length > 0 && (
        <p className="previewMsg" onClick={() => setOpen(true)}>
          {d.game.chat[0].join(" · ")}
        </p>
      )}
      {open && (
        <>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem(
                "message",
              ) as HTMLInputElement;
              if (input.value.trim()) {
                send("chat", { text: input.value.trim() });
                input.value = "";
              }
            }}
          >
            <input
              name="message"
              placeholder="Message the room"
              maxLength={160}
              autoComplete="off"
            />
            <button title="Send message">
              <Send />
            </button>
          </form>
          <div className="row">
            {["👏", "🎲", "🤝", "😅"].map((text) => (
              <button key={text} onClick={() => send("chat", { text })}>
                {text}
              </button>
            ))}
          </div>
          <div className="feed" aria-live="polite">
            {d.game.chat.map(([n, m], i) => (
              <p key={i}>
                <b>{n}</b> · {m}
              </p>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
