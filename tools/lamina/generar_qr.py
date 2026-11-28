"""Genera el QR de la experiencia publicada (sin dependencias externas).

Uso:  python tools/lamina/generar_qr.py [URL]
Salida: tools/lamina/qr.png (lo usa lamina-a4.html; luego correr exportar.ps1)

Implementa QR modelo 2, modo byte, corrección M, versión automática 1 a 6,
con selección de máscara por penalización (ISO/IEC 18004).
"""
import os
import struct
import sys
import zlib

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://wallka-tech.github.io/ucv-demo-planta/'
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qr.png')

# (codewords totales, ECC por bloque, [(bloques, datos por bloque), ...]) para corrección M
TABLA_M = {
    1: (26, 10, [(1, 16)]), 2: (44, 16, [(1, 28)]), 3: (70, 26, [(1, 44)]), 4: (100, 18, [(2, 32)]),
    5: (134, 24, [(2, 43)]), 6: (172, 16, [(4, 27)]), 7: (196, 18, [(4, 31)]),
    8: (242, 22, [(2, 38), (2, 39)]), 9: (292, 22, [(3, 36), (2, 37)]), 10: (346, 26, [(4, 43), (1, 44)]),
}
ALINEACION = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38],
              8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]}

# ---------------------------------------------------------------- Reed-Solomon en GF(256)
EXP = [0] * 512
LOG = [0] * 256
x = 1
for i in range(255):
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if x & 0x100:
        x ^= 0x11D
for i in range(255, 512):
    EXP[i] = EXP[i - 255]


def gmul(a, b):
    return 0 if a == 0 or b == 0 else EXP[LOG[a] + LOG[b]]


def generador(n):
    g = [1]
    for i in range(n):
        g2 = [0] * (len(g) + 1)
        for j, c in enumerate(g):
            g2[j] ^= c
            g2[j + 1] ^= gmul(c, EXP[i])
        g = g2
    return g


def ecc(datos, n):
    g = generador(n)
    resto = list(datos) + [0] * n
    for i in range(len(datos)):
        c = resto[i]
        if c:
            for j in range(1, len(g)):
                resto[i + j] ^= gmul(g[j], c)
    return resto[len(datos):]


# ---------------------------------------------------------------- codificación de datos
def codewords(texto):
    datos = texto.encode('utf-8')
    for v in range(1, 7):  # 7+ necesita bloques de versión, no implementados
        total, n_ecc, grupos = TABLA_M[v]
        cap = sum(b * d for b, d in grupos)
        bits_cuenta = 8 if v < 10 else 16
        if 4 + bits_cuenta + 8 * len(datos) <= cap * 8:
            break
    else:
        raise SystemExit('URL demasiado larga para este generador')
    bits = '0100' + format(len(datos), f'0{bits_cuenta}b') + ''.join(format(b, '08b') for b in datos)
    bits += '0' * min(4, cap * 8 - len(bits))
    bits += '0' * (-len(bits) % 8)
    cw = [int(bits[i:i + 8], 2) for i in range(0, len(bits), 8)]
    relleno = [0xEC, 0x11]
    while len(cw) < cap:
        cw.append(relleno[(len(cw) - len(bits) // 8) % 2])
    bloques, k = [], 0
    for b, d in grupos:
        for _ in range(b):
            bloques.append(cw[k:k + d])
            k += d
    eccs = [ecc(b, n_ecc) for b in bloques]
    final = []
    for i in range(max(len(b) for b in bloques)):
        final += [b[i] for b in bloques if i < len(b)]
    for i in range(n_ecc):
        final += [e[i] for e in eccs]
    return v, final


# ---------------------------------------------------------------- matriz
def construir(v, cw):
    n = 17 + 4 * v
    m = [[None] * n for _ in range(n)]

    def finder(r, c):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                rr, cc = r + dr, c + dc
                if 0 <= rr < n and 0 <= cc < n:
                    dentro = 0 <= dr <= 6 and 0 <= dc <= 6
                    oscuro = dentro and (dr in (0, 6) or dc in (0, 6) or (2 <= dr <= 4 and 2 <= dc <= 4))
                    m[rr][cc] = 1 if oscuro else 0

    finder(0, 0)
    finder(0, n - 7)
    finder(n - 7, 0)
    for i in range(8, n - 8):
        m[6][i] = m[i][6] = 1 if i % 2 == 0 else 0
    pos = ALINEACION[v]
    for r in pos:
        for c in pos:
            if m[r][c] is not None:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    m[r + dr][c + dc] = 1 if max(abs(dr), abs(dc)) != 1 else 0
    m[4 * v + 9][8] = 1  # módulo oscuro
    reservado = [[c is not None for c in fila] for fila in m]
    # áreas de formato (se escriben después)
    for i in range(9):
        reservado[8][i] = reservado[i][8] = True
    for i in range(8):
        reservado[8][n - 1 - i] = reservado[n - 1 - i][8] = True
    if v >= 7:
        for i in range(6):
            for j in range(3):
                reservado[i][n - 11 + j] = reservado[n - 11 + j][i] = True

    bits = ''.join(format(c, '08b') for c in cw)
    k = 0
    col = n - 1
    subiendo = True
    datos_pos = []
    while col > 0:
        if col == 6:
            col -= 1
        filas = range(n - 1, -1, -1) if subiendo else range(n)
        for r in filas:
            for c in (col, col - 1):
                if not reservado[r][c]:
                    datos_pos.append((r, c))
                    m[r][c] = int(bits[k]) if k < len(bits) else 0
                    k += 1
        subiendo = not subiendo
        col -= 2
    return m, datos_pos, n


MASCARAS = [
    lambda r, c: (r + c) % 2 == 0, lambda r, c: r % 2 == 0, lambda r, c: c % 3 == 0,
    lambda r, c: (r + c) % 3 == 0, lambda r, c: (r // 2 + c // 3) % 2 == 0,
    lambda r, c: (r * c) % 2 + (r * c) % 3 == 0, lambda r, c: ((r * c) % 2 + (r * c) % 3) % 2 == 0,
    lambda r, c: ((r + c) % 2 + (r * c) % 3) % 2 == 0,
]


def formato(mascara):
    d = (0b00 << 3) | mascara  # nivel M = 00
    b = d << 10
    for i in range(14, 9, -1):
        if b & (1 << i):
            b ^= 0x537 << (i - 10)
    return ((d << 10) | b) ^ 0x5412


def poner_formato(m, n, mascara):
    f = formato(mascara)
    bit = lambda i: (f >> i) & 1
    # Copia 1, alrededor del patrón de arriba a la izquierda
    for i in range(6):
        m[i][8] = bit(i)
    m[7][8] = bit(6)
    m[8][8] = bit(7)
    m[8][7] = bit(8)
    for i in range(9, 15):
        m[8][14 - i] = bit(i)
    # Copia 2, repartida entre abajo a la izquierda y arriba a la derecha
    for i in range(8):
        m[8][n - 1 - i] = bit(i)
    for i in range(8, 15):
        m[n - 15 + i][8] = bit(i)
    m[n - 8][8] = 1  # módulo oscuro


def penalizacion(m, n):
    p = 0
    for linea in [m[r] for r in range(n)] + [[m[r][c] for r in range(n)] for c in range(n)]:
        run = 1
        for i in range(1, n):
            if linea[i] == linea[i - 1]:
                run += 1
            else:
                if run >= 5:
                    p += run - 2
                run = 1
        if run >= 5:
            p += run - 2
        s = ''.join(map(str, linea))
        p += 40 * (s.count('10111010000') + s.count('00001011101'))
    for r in range(n - 1):
        for c in range(n - 1):
            if m[r][c] == m[r][c + 1] == m[r + 1][c] == m[r + 1][c + 1]:
                p += 3
    oscuros = sum(map(sum, m))
    p += 10 * (abs(oscuros * 100 // (n * n) - 50) // 5)
    return p


def qr(texto):
    v, cw = codewords(texto)
    mejor = None
    for k, f in enumerate(MASCARAS):
        m, pos, n = construir(v, cw)
        for r, c in pos:
            if f(r, c):
                m[r][c] ^= 1
        poner_formato(m, n, k)
        p = penalizacion(m, n)
        if mejor is None or p < mejor[0]:
            mejor = (p, m, n, k, v)
    return mejor


def png(m, n, ruta, escala=16, borde=4):
    lado = (n + 2 * borde) * escala
    filas = []
    for y in range(lado):
        r = y // escala - borde
        fila = bytearray([0])
        for xx in range(lado):
            c = xx // escala - borde
            oscuro = 0 <= r < n and 0 <= c < n and m[r][c]
            fila += bytes((5, 4, 11)) if oscuro else bytes((255, 255, 255))
        filas.append(bytes(fila))
    raw = zlib.compress(b''.join(filas), 9)

    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xFFFFFFFF)

    with open(ruta, 'wb') as fh:
        fh.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', lado, lado, 8, 2, 0, 0, 0))
                 + chunk(b'IDAT', raw) + chunk(b'IEND', b''))


if __name__ == '__main__':
    p, m, n, k, v = qr(URL)
    png(m, n, SALIDA)
    print(f'QR versión {v} ({n}x{n}), máscara {k}: {URL}\n-> {SALIDA}')
