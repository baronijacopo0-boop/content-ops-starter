import { useCallback, useEffect, useRef, useState } from 'react';

// Intro della home: un portatile si apre, lo schermo si accende con il logo e poi
// "entri" nello schermo e compare il sito. Si salta con un click o un tasto.
// Lo script in <head> (introBootScript) decide prima del primo disegno se mostrarla:
// niente intro senza JavaScript, con "riduci movimento" o se apri un link con #.

const TOTAL = 4200; // durata in ms, deve combaciare con le animazioni in main.css
const OUT = 450;

export const introBootScript = `(function(){try{var d=document.documentElement;if(location.hash||matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('pc-intro-on');}catch(e){}})();`;

export function PcIntro() {
    const [state, setState] = useState<'run' | 'out' | 'done'>('run');
    const timers = useRef<number[]>([]);

    const finish = useCallback(() => {
        setState('done');
        document.documentElement.classList.remove('pc-intro-on');
    }, []);

    const skip = useCallback(() => {
        timers.current.forEach(clearTimeout);
        setState('out');
        timers.current = [window.setTimeout(finish, OUT)];
    }, [finish]);

    useEffect(() => {
        if (!document.documentElement.classList.contains('pc-intro-on')) {
            setState('done');
            return;
        }
        window.scrollTo(0, 0);
        timers.current = [window.setTimeout(finish, TOTAL)];
        const onKey = () => skip();
        window.addEventListener('keydown', onKey);
        window.addEventListener('wheel', onKey, { passive: true });
        return () => {
            timers.current.forEach(clearTimeout);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('wheel', onKey);
        };
    }, [finish, skip]);

    if (state === 'done') return null;
    return (
        <div className={`pc-intro ${state === 'out' ? 'pc-intro--out' : ''}`} onClick={skip} aria-hidden="true">
            <div className="pc-floor" />
            <div className="pc-scene">
                <div className="pc">
                    <div className="pc-lid">
                        <div className="pc-lid-back">
                            <img src="/images/jsf/monogram.png" alt="" />
                        </div>
                        <div className="pc-screen">
                            <div className="pc-display">
                                <div className="pc-boot">
                                    <img src="/images/jsf/logo.png" alt="" className="pc-boot-logo" />
                                    <p className="pc-boot-line">
                                        <span>&gt; avvio jacopo_sei_fuori</span>
                                        <i />
                                    </p>
                                    <div className="pc-boot-bar">
                                        <b />
                                    </div>
                                </div>
                                <div className="pc-flash" />
                            </div>
                            <span className="pc-cam" />
                        </div>
                    </div>
                    <div className="pc-base">
                        <div className="pc-keys">
                            {Array.from({ length: 48 }, (_, i) => (
                                <span key={i} />
                            ))}
                        </div>
                        <div className="pc-pad" />
                        <span className="pc-led" />
                    </div>
                </div>
            </div>
            <span className="pc-skip">Clicca per saltare</span>
        </div>
    );
}
