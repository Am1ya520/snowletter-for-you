"""Generate the original 16-second seamless music-box loop. Python standard library only."""
import base64
import re
import math
import pathlib
import struct
import wave

rate = 16000
length = 16
notes = [72, 76, 79, 83, 81, 79, 76, 74, 72, 76, 79, 86, 83, 79, 76, 74]
frames = [0.0] * (rate * length)
for beat, note in enumerate(notes):
    freq = 440 * 2 ** ((note - 69) / 12)
    for i in range(rate * 3):
        t = i / rate
        envelope = min(t / 0.012, 1) * math.exp(-2.6 * t)
        tone = math.sin(2 * math.pi * freq * t) + 0.24 * math.sin(2 * math.pi * freq * 2 * t)
        frames[(beat * rate + i) % len(frames)] += tone * envelope * 0.16
out = pathlib.Path(__file__).parent / 'assets' / 'snowfall.wav'
out.parent.mkdir(exist_ok=True)
with wave.open(str(out), 'wb') as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(rate)
    wav.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v)) * 32767)) for v in frames))
html = out.parent.parent / 'index.html'
source = html.read_text(encoding='utf-8')
uri = 'data:audio/wav;base64,' + base64.b64encode(out.read_bytes()).decode('ascii')
source = re.sub(r'(<audio id="soundtrack" src=")[^"]+', lambda m: m[1] + uri, source)
with html.open('w', encoding='utf-8', newline='\n') as page:
    page.write(source)
print(f'Generated and embedded {out.name}: {out.stat().st_size} bytes, {length}s, mono PCM')
