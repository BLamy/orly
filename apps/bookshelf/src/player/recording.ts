import { useEffect, useState } from 'react';

/**
 * Recordings are downloaded whole and played from memory. The site's host sends
 * all of a file when it's asked for a part, and so does the service worker for
 * books saved offline. A browser can't seek in sound it gets that way.
 */
interface Recording {
  /** somewhere an <audio> element can play and seek it */
  src: Promise<string>;
  users: number;
  drop: () => void;
}

const recordings = new Map<string, Recording>();

function download(url: string): Recording {
  const request = new AbortController();
  let local: string | null = null;
  const src = fetch(url, { signal: request.signal })
    .then((response) => (response.ok ? response.blob() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((sound) => {
      if (request.signal.aborted) return url;
      return (local = URL.createObjectURL(sound));
    })
    // The <audio> element will find out what's wrong with it, and say so.
    .catch(() => url);
  const drop = () => {
    request.abort();
    if (local) URL.revokeObjectURL(local);
  };
  return { src, users: 0, drop };
}

/** Get a recording, or keep it, until `release` is called. */
export function holdRecording(url: string): { src: Promise<string>; release: () => void } {
  const recording = recordings.get(url) ?? download(url);
  recordings.set(url, recording);
  recording.users++;
  const release = () => {
    // Not right away: a player takes over what was fetched ahead for it just as
    // whoever fetched it lets go.
    setTimeout(() => {
      if (--recording.users > 0) return;
      recordings.delete(url);
      recording.drop();
    });
  };
  return { src: recording.src, release };
}

/** A recording to play: `pending` until it's here. */
export function useRecording(url: string | null): { src: string | null; pending: boolean } {
  const [ready, setReady] = useState<{ url: string; src: string } | null>(null);
  useEffect(() => {
    if (!url) return;
    let wanted = true;
    const recording = holdRecording(url);
    void recording.src.then((src) => wanted && setReady({ url, src }));
    return () => {
      wanted = false;
      setReady(null); // this address is about to stop working
      recording.release();
    };
  }, [url]);

  // `ready` can still be about the recording before this one.
  const src = url && ready?.url === url ? ready.src : null;
  return { src, pending: !!url && !src };
}
