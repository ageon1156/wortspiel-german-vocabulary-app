import { useState } from "react";
import { dayKey } from "./lib/srs";
import { useHasVoice } from "./lib/speech";
import { parseProgress, setProgress, useProgress, type Progress } from "./lib/store";

export function Settings({ onExit }: { onExit: () => void }) {
  const p = useProgress();
  const hasVoice = useHasVoice();
  const [message, setMessage] = useState("");
  const [incoming, setIncoming] = useState<Progress | null>(null);
  const json = () => JSON.stringify(p, null, 2);

  const save = async () => {
    const file = new File([json()], `wortspiel-${dayKey()}.json`, { type: "application/json" });
    // Phones: the share sheet can save to Files. Computers: a normal download.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json());
      setMessage("Copied. Paste it into a note or a .json file to keep it.");
    } catch {
      setMessage("Your browser didn't allow copying. Use the file export instead.");
    }
  };

  const read = async (file?: File) => {
    if (!file) return;
    try {
      setIncoming(parseProgress(await file.text()));
      setMessage("");
    } catch {
      setIncoming(null);
      setMessage("That file isn't a Wortspiel export. Nothing was changed.");
    }
  };

  return (
    <main className="screen">
      <header className="bar"><button className="close" onClick={onExit} aria-label="Back">✕</button><h1>Settings</h1></header>

      <section>
        <h2>Sound</h2>
        {hasVoice ? (
          <label className="check">
            <input type="checkbox" id="autospeak" checked={p.autoSpeak} onChange={(e) => setProgress({ ...p, autoSpeak: e.target.checked })} />
            Say words and sentences after I answer
          </label>
        ) : (
          <p>This device has no German (de-DE) voice, so you'll see the written pronunciation only. You can usually add a German voice in the phone's text-to-speech settings.</p>
        )}
      </section>

      <section>
        <h2>Pronunciation key</h2>
        <p>Say the CAPITALS louder. <b>ow</b> as in “cow”. <b>kh</b> is the rough sound in “loch”. <b>hy</b> is the soft sound at the start of “huge”. <b>ue</b> is “ee” said with round lips. <b>uh</b> is the short sound at the end of “sofa”.</p>
      </section>

      <section>
        <h2>Your progress</h2>
        <p>It is saved only in this browser. Export it now and then as a backup, or to move to another device.</p>
        <div className="actions">
          <button className="secondary" onClick={save}>Export file</button>
          <button className="secondary" onClick={copy}>Copy as text</button>
          <label className="secondary filebutton">Import file
            <input type="file" id="import" accept=".json,application/json" onChange={(e) => { read(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        {incoming && (
          <div className="confirm" role="alert">
            <p>Replace your progress here ({p.xp} XP, {Object.keys(p.cards).length} words) with the file's ({incoming.xp} XP, {Object.keys(incoming.cards).length} words)?</p>
            <div className="actions">
              <button className="primary" onClick={() => { setProgress(incoming); setIncoming(null); setMessage("Progress imported."); }}>Replace my progress</button>
              <button className="secondary" onClick={() => setIncoming(null)}>Keep what I have</button>
            </div>
          </div>
        )}
        <p role="status">{message}</p>
      </section>
    </main>
  );
}
