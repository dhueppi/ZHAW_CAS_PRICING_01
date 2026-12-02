from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

import fitz
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR
from pptx.util import Inches


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2.pptx"
REPORT = ROOT / "geberit-gb25-de-entire.pdf"
OUTPUT = ROOT / "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2_Geberit_Design.pptx"
ASSETS = Path(__file__).resolve().parent / "assets"
BRAND_BLUE = (0, 70, 115)
TITLE_BLUE = "0A5A96"
RULE_BLUE = "D9E2EB"

PALETTE = {
    "13293D": "004673",
    "00797A": "0A5A96",
    "D9A441": "376EAC",
    "7FB8B4": "96B4D2",
    "EAF3F2": "E9F0FB",
    "E3E8EC": "D9E2EB",
    "1E3A52": "0A5A96",
    "F6F9FA": "F7F9FC",
    "FBEDEA": "FBEFF0",
    "E8C987": "96B4D2",
    "8A6A1F": "0A5A96",
    "B8862B": "0A5A96",
}


def extract_logos():
    if not REPORT.exists():
        raise FileNotFoundError(f"Geberit annual report not found: {REPORT}")

    document = fitz.open(REPORT)
    if document.is_encrypted and not document.authenticate(""):
        raise ValueError(f"Cannot open the report to extract its wordmark: {REPORT}")

    # Crop the white Geberit wordmark from the report cover, then make its
    # blue background transparent so it can sit on either light or dark slides.
    pixmap = document[0].get_pixmap(
        matrix=fitz.Matrix(5, 5),
        clip=fitz.Rect(442, 24, 556, 50),
        alpha=False,
    )
    image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
    background = image.getpixel((1, 1))
    if sum(abs(a - b) for a, b in zip(background, BRAND_BLUE)) > 6:
        raise ValueError(f"Unexpected cover color in report logo crop: {background}")

    white = Image.new("RGBA", image.size, (255, 255, 255, 0))
    blue = Image.new("RGBA", image.size, (*BRAND_BLUE, 0))
    white_pixels = white.load()
    blue_pixels = blue.load()
    source_pixels = image.load()
    denominators = tuple(255 - channel for channel in BRAND_BLUE)

    for y in range(image.height):
        for x in range(image.width):
            pixel = source_pixels[x, y]
            alpha = round(
                255
                * sum(max(0, pixel[i] - BRAND_BLUE[i]) for i in range(3))
                / sum(denominators)
            )
            white_pixels[x, y] = (255, 255, 255, alpha)
            blue_pixels[x, y] = (*BRAND_BLUE, alpha)

    bbox = white.getbbox()
    if bbox is None:
        raise ValueError("The Geberit wordmark was not found on the report cover")
    left, top, right, bottom = bbox
    margin = 4
    crop = (
        max(0, left - margin),
        max(0, top - margin),
        min(image.width, right + margin),
        min(image.height, bottom + margin),
    )
    ASSETS.mkdir(parents=True, exist_ok=True)
    white_path = ASSETS / "geberit_logo_white.png"
    blue_path = ASSETS / "geberit_logo_blue.png"
    white.crop(crop).save(white_path)
    blue.crop(crop).save(blue_path)
    return white_path, blue_path


def recolor_package(path):
    with NamedTemporaryFile(
        dir=path.parent, prefix=path.stem + ".", suffix=".tmp.pptx", delete=False
    ) as temporary:
        temporary_path = Path(temporary.name)

    try:
        with ZipFile(path, "r") as source, ZipFile(
            temporary_path, "w", compression=ZIP_DEFLATED
        ) as target:
            for entry in source.infolist():
                content = source.read(entry.filename)
                if entry.filename.endswith(".xml"):
                    for old, new in PALETTE.items():
                        content = content.replace(
                            old.encode("ascii"), new.encode("ascii")
                        )
                target.writestr(entry, content)
        temporary_path.replace(path)
    finally:
        temporary_path.unlink(missing_ok=True)


def add_branding():
    if not SOURCE.exists():
        raise FileNotFoundError(f"Source presentation not found: {SOURCE}")
    white_logo, blue_logo = extract_logos()
    deck = Presentation(SOURCE)
    dark_slides = {0, 9}

    for index, slide in enumerate(deck.slides):
        logo = white_logo if index in dark_slides else blue_logo
        slide.shapes.add_picture(
            str(logo), Inches(11.58), Inches(0.22), width=Inches(1.15)
        )

        if index not in dark_slides:
            rule = slide.shapes.add_connector(
                MSO_CONNECTOR.STRAIGHT,
                Inches(0.6),
                Inches(1.49),
                Inches(12.73),
                Inches(1.49),
            )
            rule.line.color.rgb = RGBColor.from_string(RULE_BLUE)
            rule.line.width = Inches(0.008)

            for shape in slide.shapes:
                if (
                    getattr(shape, "has_text_frame", False)
                    and abs(shape.top - Inches(0.62)) < Inches(0.04)
                    and shape.left < Inches(1.0)
                    and shape.width > Inches(10.0)
                ):
                    for paragraph in shape.text_frame.paragraphs:
                        for run in paragraph.runs:
                            if run.text:
                                run.font.color.rgb = RGBColor.from_string(TITLE_BLUE)

    deck.save(OUTPUT)
    recolor_package(OUTPUT)
    print(f"Branded presentation written to {OUTPUT}")
    print(f"Slides: {len(deck.slides)}; report-derived wordmarks: {white_logo.name}, {blue_logo.name}")


if __name__ == "__main__":
    add_branding()
