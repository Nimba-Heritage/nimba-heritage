import sharp from "sharp";
import { describe, expect, it } from "vitest";
import * as f from "../../../tests/fichiers";
import { convertirImage } from "./image";
import { reconnaitreAudio, reconnaitrePreuve } from "./types-fichiers";

const photo = () => sharp({ create: { width: 60, height: 40, channels: 3, background: "#07451e" } });

describe("reconnaissance des fichiers", () => {
  it("accepte MP3 et M4A", () => {
    expect(reconnaitreAudio(f.mp3)?.extension).toBe("mp3");
    expect(reconnaitreAudio(Buffer.from([0xff, 0xfb, 0x90, 0x00]))?.extension).toBe("mp3");
    expect(reconnaitreAudio(f.m4a)?.extension).toBe("m4a");
  });

  it.each([
    ["une vidéo MP4", f.video],
    ["une photo HEIC", f.heic],
    ["un SVG", f.svg],
    ["un PDF", f.pdf],
    ["un JPEG, dont le début ressemble à une trame MP3", Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
    ["un fichier vide", Buffer.alloc(0)],
    ["un M4A tronqué", f.m4a.subarray(0, 40)],
  ])("refuse %s comme audio", (_, octets) => expect(reconnaitreAudio(octets)).toBeNull());

  it("accepte PDF, JPEG et PNG comme preuve, et rien d'autre", async () => {
    expect(reconnaitrePreuve(f.pdf)?.mime).toBe("application/pdf");
    expect(reconnaitrePreuve(await photo().jpeg().toBuffer())?.mime).toBe("image/jpeg");
    expect(reconnaitrePreuve(await photo().png().toBuffer())?.mime).toBe("image/png");
    expect(reconnaitrePreuve(f.svg)).toBeNull();
    expect(reconnaitrePreuve(Buffer.from("<html>"))).toBeNull();
  });
});

describe("conversion des images", () => {
  it("retire la position GPS et respecte l'orientation", async () => {
    const source = await photo()
      .withExif({ IFD0: { Make: "Telephone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "9/1 30/1 0/1" } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(source).metadata()).exif).toBeDefined();

    const resultat = await sharp(await convertirImage(source)).metadata();
    expect(resultat.format).toBe("webp");
    expect(resultat.exif).toBeUndefined();
    expect(resultat.xmp).toBeUndefined();
    expect([resultat.width, resultat.height]).toEqual([40, 60]);
  });

  it("limite la taille à 2000 pixels", async () => {
    const grande = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "white" } }).png().toBuffer();
    const { width, height } = await sharp(await convertirImage(grande)).metadata();
    expect([width, height]).toEqual([2000, 1000]);
  });

  it.each([["SVG", f.svg], ["HEIC", f.heic], ["PDF", f.pdf]])("refuse un fichier %s", (_, octets) =>
    expect(convertirImage(octets)).rejects.toThrow("Format refusé"));

  it("refuse une image abîmée", async () => {
    const abimee = (await photo().jpeg().toBuffer()).subarray(0, 100);
    await expect(convertirImage(abimee)).rejects.toThrow("illisible");
  });
});
