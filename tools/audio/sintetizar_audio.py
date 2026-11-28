"""Sintetiza el audio de la demo "Planta UCV" (musica, ambiente y efectos).

Uso:  python tools/audio/sintetizar_audio.py
Salida: src/assets/ucv-planta/audio/*.mp3 (128 kbps, via ffmpeg)

Todo se genera con numpy a 44.1 kHz. Los loops son continuos: se renderizan
dos vueltas y se guarda la segunda, que ya incluye las colas de la primera.
Tempo de la musica: 128 BPM, 16 compases = 30.0 s exactos.
"""
import os
import shutil
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SALIDA = os.path.join(RAIZ, 'src', 'assets', 'ucv-planta', 'audio')
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- utilidades
def t_(seg):
    return np.arange(int(seg * SR)) / SR


def nota(n):
    """Numero MIDI a Hz."""
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.2):
    total = n / SR
    t = np.arange(n) / SR
    e = np.ones(n) * s
    e[t < a] = t[t < a] / a
    m = (t >= a) & (t < a + d)
    e[m] = 1 - (1 - s) * (t[m] - a) / d
    rel = t > total - r
    e[rel] *= np.clip((total - t[rel]) / r, 0, 1)
    return e


def lowpass(x, fc):
    """Paso bajo de un polo (recursivo) aplicado en bloque con numpy."""
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    b = 1 - a
    for i in range(len(x)):  # suficiente para los tamanos de este proyecto
        acc = b * x[i] + a * acc
        y[i] = acc
    return y


def highpass(x, fc):
    return x - lowpass(x, fc)


def delay(x, seg, fb=0.35, mix=0.25):
    d = int(seg * SR)
    y = x.copy()
    for k in range(1, 6):
        if d * k >= len(x):
            break
        y[d * k:] += x[:-d * k] * (fb ** k) * mix / fb
    return y


def reverb(x, mix=0.18):
    """Reverb barata: varios ecos cortos con caida."""
    y = x.copy()
    for ms, g in ((29, .5), (37, .45), (53, .38), (71, .3), (97, .24), (131, .18), (173, .12)):
        d = int(ms / 1000 * SR)
        y[d:] += x[:-d] * g * mix
    return y


def normalizar(x, pico=0.89):
    m = np.max(np.abs(x)) or 1.0
    return x / m * pico


def fade(x, ini=0.005, fin=0.02):
    a, b = int(ini * SR), int(fin * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def campana(f, dur, amp=1.0, brillo=1.0):
    t = t_(dur)
    s = (np.sin(2 * np.pi * f * t)
         + 0.35 * brillo * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 6)
         + 0.18 * brillo * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9))
    return amp * s * np.exp(-t * 3.2) * np.minimum(1, t / 0.004)


def poner(dst, src, seg, gain=1.0):
    i = int(seg * SR)
    j = min(len(dst), i + len(src))
    if j > i:
        dst[i:j] += src[:j - i] * gain


def guardar_mp3(nombre, x, estereo=None):
    os.makedirs(SALIDA, exist_ok=True)
    if estereo is None:
        datos = x[:, None]
    else:
        datos = np.stack([x, estereo], axis=1)
    pcm = (np.clip(datos, -1, 1) * 32767).astype('<i2')
    tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False)
    tmp.close()
    with wave.open(tmp.name, 'wb') as w:
        w.setnchannels(pcm.shape[1])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    destino = os.path.join(SALIDA, nombre)
    subprocess.run([shutil.which('ffmpeg') or 'ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name,
                    '-codec:a', 'libmp3lame', '-b:a', '128k', destino], check=True)
    os.unlink(tmp.name)
    print(f'{nombre:24s} {len(x) / SR:5.2f} s  {os.path.getsize(destino) / 1024:6.1f} KB')


# ---------------------------------------------------------------- efectos
def sfx_aparecer():
    """1.5 s. Barrido que sube hasta 0.6 s (pico del rebote), arpegio
    escalonado con las estaciones (0.33 s a 0.75 s) y destello al encender
    el filete (1.0 s, fotograma 30)."""
    dur = 1.5
    x = np.zeros(int(dur * SR))
    t = t_(dur)
    ruido = rng.standard_normal(len(t))
    barrido = highpass(lowpass(ruido, 3000), 400)
    env = np.clip(t / 0.6, 0, 1) ** 2 * np.exp(-np.clip(t - 0.6, 0, None) * 5)
    x += barrido * env * 0.35
    sube = np.sin(2 * np.pi * np.cumsum(200 + 900 * np.clip(t / 0.6, 0, 1) ** 2) / SR)
    x += sube * env * 0.25
    # estaciones apareciendo: fotogramas 10, 14, 18, 22, 26 (+4 de pop)
    for k, n in enumerate((72, 76, 79, 83, 86)):
        poner(x, campana(nota(n), 0.6, 0.5), (14 + 4 * k) / 30)
    # filete se enciende (fotograma 30)
    for n in (84, 88, 91, 96):
        poner(x, campana(nota(n), 0.5, 0.35, brillo=1.4), 1.0)
    x = reverb(x, 0.3)
    return fade(normalizar(x, 0.85), 0.002, 0.15)


def sfx_alerta():
    """Alarma corta y amable: dos tonos que se repiten, 1.1 s."""
    x = np.zeros(int(1.1 * SR))
    for k, (seg, n) in enumerate(((0.0, 81), (0.16, 76), (0.45, 81), (0.61, 76))):
        t = t_(0.28)
        tono = np.sin(2 * np.pi * nota(n) * t) + 0.3 * np.sin(2 * np.pi * nota(n) * 2 * t)
        poner(x, tono * env_adsr(len(t), 0.008, 0.06, 0.6, 0.15) * 0.6, seg)
    return fade(normalizar(reverb(x, 0.2), 0.8))


def sfx_acierto():
    """Acorde positivo: arpegio Do mayor y destello a 0.5 s (fotograma 15,
    cuando la luz vuelve a verde en 'solucion')."""
    x = np.zeros(int(1.6 * SR))
    for k, n in enumerate((60, 64, 67, 72)):
        poner(x, campana(nota(n), 1.2, 0.6), k * 0.06)
    for n in (79, 84, 88):
        poner(x, campana(nota(n), 0.9, 0.3, brillo=1.5), 0.5)
    return fade(normalizar(reverb(x, 0.3), 0.85), 0.002, 0.2)


def sfx_error():
    """Intenta otra vez: dos notas suaves que bajan, 0.6 s."""
    x = np.zeros(int(0.6 * SR))
    for seg, n in ((0.0, 64), (0.15, 59)):
        t = t_(0.4)
        tri = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * nota(n) * t))
        poner(x, tri * np.exp(-t * 9) * np.minimum(1, t / 0.005) * 0.6, seg)
    x = lowpass(x, 2500)
    return fade(normalizar(reverb(x, 0.15), 0.75))


# ---------------------------------------------------------------- ambiente
def ambiente_fabrica():
    """Loop de 8 s (dos vueltas de 'loop_linea'): zumbido de motores, roce de
    la cinta, servos de los brazos (periodo 2 s) y clics de rodillos."""
    L = 8.0
    n = int(L * SR)
    t = np.arange(2 * n) / SR
    zumbido = (np.sin(2 * np.pi * 55 * t) * 0.5 + np.sin(2 * np.pi * 110 * t) * 0.25
               + np.sin(2 * np.pi * 165 * t) * 0.1) * (0.8 + 0.2 * np.sin(2 * np.pi * t / 4))
    cinta = lowpass(highpass(rng.standard_normal(2 * n), 150), 1200) * 0.5
    servo_f = 420 + 120 * np.sin(2 * np.pi * t / 2.0)
    servo = np.sin(2 * np.pi * np.cumsum(servo_f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 2.0)) * 0.08
    x = zumbido * 0.35 + cinta + servo
    clic = np.exp(-t_(0.03) * 180) * rng.standard_normal(int(0.03 * SR))
    for k in range(int(2 * L / 0.25)):
        poner(x, clic, k * 0.25, 0.25 if k % 2 == 0 else 0.12)
    x = x[n:]
    # cruce suave para que el ruido no salte al repetir
    c = int(0.25 * SR)
    x[:c] = x[:c] * np.linspace(0, 1, c) + x[-c:] * np.linspace(1, 0, c)
    return normalizar(x, 0.6)


# ---------------------------------------------------------------- musica
BPM = 128
BEAT = 60 / BPM            # 0.46875 s
COMPAS = 4 * BEAT          # 1.875 s, 16 compases = 30 s
PROG = [(48, (60, 64, 67, 71)),   # Cmaj7
        (43, (59, 62, 67, 74)),   # G/B -> Gadd9
        (45, (57, 60, 64, 71)),   # Am(add9)
        (41, (57, 60, 65, 69))]   # Fmaj7


def pad(freqs, dur):
    t = t_(dur)
    s = np.zeros(len(t))
    for f in freqs:
        for det in (-0.12, 0.0, 0.12):
            ff = f * 2 ** (det / 12)
            for h, a in ((1, 1.0), (2, 0.35), (3, 0.15), (4, 0.07)):
                s += a * np.sin(2 * np.pi * ff * h * t + rng.uniform(0, 6.28))
    return s / (len(freqs) * 3) * env_adsr(len(t), 0.4, 0.3, 0.8, 0.6)


def musica():
    L = 16 * COMPAS
    n = int(round(L * SR))
    izq = np.zeros(2 * n + SR)
    der = np.zeros(2 * n + SR)
    for vuelta in range(2):
        base = vuelta * L
        for c in range(16):
            raiz, acorde = PROG[c % 4]
            t0 = base + c * COMPAS
            seccion = c // 4          # 0 intro suave, 1-2 completo, 3 baja
            p = pad([nota(m) for m in acorde], COMPAS + 0.6)
            poner(izq, p, t0, 0.55)
            poner(der, p, t0 + 0.012, 0.55)
            # bajo en corcheas
            for k in range(8):
                tb = t_(BEAT / 2)
                b = np.sin(2 * np.pi * nota(raiz) * tb) * env_adsr(len(tb), 0.005, 0.05, 0.7, 0.05)
                g = 0.45 if seccion in (1, 2) else 0.3
                poner(izq, b, t0 + k * BEAT / 2, g)
                poner(der, b, t0 + k * BEAT / 2, g)
            # arpegio en semicorcheas (secciones 1 y 2)
            if seccion in (1, 2):
                patron = [0, 1, 2, 3, 2, 1, 2, 3] * 2
                for k, idx in enumerate(patron):
                    f = nota(acorde[idx] + 12)
                    pl = campana(f, 0.35, 0.18, brillo=0.6)
                    pan = 0.5 + 0.35 * np.sin(k * 0.8)
                    poner(izq, pl, t0 + k * BEAT / 4, 1 - pan)
                    poner(der, pl, t0 + k * BEAT / 4, pan)
            # bombo suave en negras, hats en contratiempo
            if seccion >= 1:
                for k in range(4):
                    tk = t_(0.25)
                    kick = np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-tk * 30)) / SR) * np.exp(-tk * 12)
                    poner(izq, kick, t0 + k * BEAT, 0.5)
                    poner(der, kick, t0 + k * BEAT, 0.5)
                    hat = np.diff(rng.standard_normal(int(0.05 * SR) + 1)) * np.exp(-t_(0.05) * 70)
                    poner(izq, hat, t0 + k * BEAT + BEAT / 2, 0.05)
                    poner(der, hat, t0 + k * BEAT + BEAT / 2, 0.06)
    izq = delay(reverb(izq, 0.25), BEAT * 0.75, 0.3, 0.15)
    der = delay(reverb(der, 0.25), BEAT * 0.75, 0.3, 0.15)
    izq, der = izq[n:2 * n], der[n:2 * n]
    m = max(np.max(np.abs(izq)), np.max(np.abs(der)))
    return izq / m * 0.85, der / m * 0.85


if __name__ == '__main__':
    guardar_mp3('sfx-aparecer.mp3', sfx_aparecer())
    guardar_mp3('sfx-alerta.mp3', sfx_alerta())
    guardar_mp3('sfx-acierto.mp3', sfx_acierto())
    guardar_mp3('sfx-error.mp3', sfx_error())
    guardar_mp3('ambiente-fabrica.mp3', ambiente_fabrica())
    izq, der = musica()
    guardar_mp3('musica-loop.mp3', izq, der)
