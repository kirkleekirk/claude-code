# sound.py outdir seconds "name=js" ... : renders what the player would hear (offline, no speakers needed) and writes one WAV each.
# js runs once inside the game before the take; it may set __each = (t, dt) => {...} to move the player. Prints loudness (LUFS) and peak.
import os, sys, asyncio, base64, wave, subprocess, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import *
async def main():
    out, sec, takes = sys.argv[1], float(sys.argv[2]), [a.split('=', 1) for a in sys.argv[3:]]; os.makedirs(out, exist_ok=True)
    async with async_playwright() as pw:
        b, page, logs = await open_page(pw, 320, 180)
        await page.goto(f'{GAME}?test=1&preset=low{os.environ.get("ARGS", "")}'); await page.wait_for_function('window.__ready === true', timeout=600000)
        for name, js in takes:
            s = await page.evaluate('''([js, sec]) => window.ALRGAR.ev(`(async () => { let __each = null, __solo = null; STATE.nextFlash = 999; AUDIO.hornG = null; Object.assign(TS.next, { dog: 999, crow: 999, owl: 999, chime: 999, gull: 999 }); ${js}; applyTimeAndWeather(0.5); updateLife(0.05);
              return await TEST_API.bounce(${sec}, (t, dt) => { U.time.value += dt; __each?.(t, dt); applyTimeAndWeather(dt); updateLife(dt); }, __solo); })()`)''', [js, sec])
            p = f'{out}/{name}.wav'; w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(32000); w.writeframes(base64.b64decode(s)); w.close()
            e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
            print(f"{name:16s} loudness {re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', e)[-1]:>6} LUFS   peak {re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', e)[-1]:>6} dB", flush=True)
        print('\n'.join([l for l in logs if 'error' in l.lower() or 'warn' in l.lower()][:12])); await b.close()
asyncio.run(main())
