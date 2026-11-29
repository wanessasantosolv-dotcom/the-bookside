"""Processa um arquivo local autorizado. Requer Pillow e NumPy."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 16_000_000


def extrair(imagem, pontos, largura, altura):
    """Homografia inversa, com pontos no sentido horário a partir do topo esquerdo."""
    if not 16 <= largura <= 512 or not 128 <= altura <= 2048:
        raise ValueError("Dimensões de saída fora dos limites")
    if len(pontos) != 4 or any(not (0 <= x < imagem.width and 0 <= y < imagem.height) for x, y in pontos):
        raise ValueError("Informe quatro vértices dentro da imagem orientada")
    lados = np.roll(pontos, -1, axis=0) - np.asarray(pontos)
    curvaturas = lados[:, 0] * np.roll(lados[:, 1], -1) - lados[:, 1] * np.roll(lados[:, 0], -1)
    if not np.all(curvaturas > 0):
        raise ValueError("Informe os pontos de um quadrilátero convexo no sentido horário")
    destino = [(0, 0), (largura - 1, 0), (largura - 1, altura - 1), (0, altura - 1)]
    matriz, valores = [], []
    for (u, v), (x, y) in zip(destino, pontos):
        matriz.extend([[u, v, 1, 0, 0, 0, -x*u, -x*v], [0, 0, 0, u, v, 1, -y*u, -y*v]])
        valores.extend([x, y])
    coeficientes = np.linalg.solve(matriz, valores)
    return imagem.transform((largura, altura), Image.Transform.PERSPECTIVE, coeficientes, Image.Resampling.BICUBIC)


def paleta(imagem):
    amostra = imagem.convert("RGB")
    amostra.thumbnail((96, 96))
    cores = amostra.quantize(colors=5)
    rgb = cores.getpalette()
    return ["#" + bytes(rgb[3*i:3*i+3]).hex() for _, i in sorted(cores.getcolors(), reverse=True)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("entrada", type=Path)
    parser.add_argument("--isbn", required=True)
    parser.add_argument("--fonte", required=True)
    parser.add_argument("--autorizacao")
    parser.add_argument("--vertices", type=json.loads)
    parser.add_argument("--saida", type=Path)
    parser.add_argument("--largura", type=int, default=120)
    parser.add_argument("--altura", type=int, default=640)
    args = parser.parse_args()
    isbn = "".join(c for c in args.isbn if c not in "- ")
    if len(isbn) != 13 or not isbn.isascii() or not isbn.isdecimal() or not isbn.startswith(("978", "979")) or sum(int(c) * (1, 3)[i % 2] for i, c in enumerate(isbn)) % 10:
        parser.error("ISBN-13 inválido")
    if args.vertices is not None and not (args.saida and args.autorizacao):
        parser.error("A extração requer arquivo de saída e registro da autorização")
    with Image.open(args.entrada) as arquivo:
        imagem = ImageOps.exif_transpose(arquivo).convert("RGB")
    resultado = {"isbn": isbn, "fonte": args.fonte, "versao": 1, "sha256": hashlib.file_digest(args.entrada.open("rb"), "sha256").hexdigest()}
    if args.vertices is not None:
        imagem = extrair(imagem, args.vertices, args.largura, args.altura)
        imagem.save(args.saida, "WEBP", quality=86)
        resultado.update(metodo="original", autorizacao=args.autorizacao, arte=str(args.saida))
    else:
        resultado.update(metodo="analise-da-capa", arte=None)
    print(json.dumps({**resultado, "dimensoes": imagem.size, "paleta": paleta(imagem)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
