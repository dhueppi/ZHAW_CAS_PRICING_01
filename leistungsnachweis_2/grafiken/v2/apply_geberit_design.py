import argparse
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

import fitz
from PIL import Image
from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR
from pptx.util import Inches


ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SOURCE = ROOT / "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2.pptx"
REPORT = ROOT / "geberit-gb25-de-entire.pdf"
DEFAULT_OUTPUT = ROOT / "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2_Geberit_Design.pptx"
ASSETS = Path(__file__).resolve().parent / "assets"
BRAND_BLUE = (0, 70, 115)
TITLE_BLUE = "0A5A96"
RULE_BLUE = "D9E2EB"
PALE_BLUE = "96B4D2"
STRONG_BLUE = "0A5A96"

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
CHART_NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "c": "http://schemas.openxmlformats.org/drawingml/2006/chart",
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
                    if entry.filename in {
                        "ppt/charts/chart1.xml",
                        "ppt/charts/chart2.xml",
                        "ppt/charts/chart3.xml",
                    }:
                        content = restyle_chart_labels(entry.filename, content)
                target.writestr(entry, content)
        temporary_path.replace(path)
    finally:
        temporary_path.unlink(missing_ok=True)


def restyle_chart_labels(filename, content):
    root = etree.fromstring(content)
    series = root.xpath("//c:ser", namespaces=CHART_NS)

    white_label_series = {
        "ppt/charts/chart1.xml": (1,),
        "ppt/charts/chart2.xml": (1, 3),
        "ppt/charts/chart3.xml": (),
    }[filename]

    for index in white_label_series:
        labels = series[index].find(f"{{{CHART_NS['c']}}}dLbls")
        for color in labels.xpath(
            ".//a:solidFill/a:srgbClr", namespaces=CHART_NS
        ):
            color.set("val", "FFFFFF")

    if filename == "ppt/charts/chart3.xml":
        for color in series[0].xpath(
            "./c:spPr/a:solidFill/a:srgbClr", namespaces=CHART_NS
        ):
            color.set("val", "5B6B7A")

    return etree.tostring(root, encoding="UTF-8", xml_declaration=True)


def set_run_color(run, color):
    run.font.color.rgb = RGBColor.from_string(color)


def improve_text_contrast(deck):
    white = "FFFFFF"
    slides = list(deck.slides)

    for shape in slides[0].shapes:
        if not getattr(shape, "has_text_frame", False):
            continue
        for paragraph in shape.text_frame.paragraphs:
            for run in paragraph.runs:
                if (
                    "Empfehlung an die Geschäftsleitung" in run.text
                    or run.text.strip() == "→"
                ):
                    set_run_color(run, white)

    for shape in slides[3].shapes:
        if not getattr(shape, "has_text_frame", False):
            continue
        for paragraph in shape.text_frame.paragraphs:
            for run in paragraph.runs:
                if run.text.strip().startswith("Value Message"):
                    set_run_color(run, PALE_BLUE)

    for shape in slides[4].shapes:
        if (
            getattr(shape, "has_text_frame", False)
            and shape.text.startswith("PHASE 1 · BASIS-PRICING")
        ):
            shape.fill.solid()
            shape.fill.fore_color.rgb = RGBColor.from_string(STRONG_BLUE)
            for paragraph in shape.text_frame.paragraphs:
                for run in paragraph.runs:
                    set_run_color(run, white)

    for shape in slides[9].shapes:
        if not getattr(shape, "has_text_frame", False):
            continue
        if shape.text.strip().startswith(("Q1", "Q2", "Q3", "Q4")):
            for paragraph in shape.text_frame.paragraphs:
                for run in paragraph.runs:
                    if run.text.strip().startswith(("Q1", "Q2", "Q3", "Q4")):
                        set_run_color(run, white)


def add_branding(source=DEFAULT_SOURCE, output=DEFAULT_OUTPUT):
    source = Path(source)
    output = Path(output)
    if not source.exists():
        raise FileNotFoundError(f"Source presentation not found: {source}")
    white_logo, blue_logo = extract_logos()
    deck = Presentation(source)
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

    improve_text_contrast(deck)
    deck.save(output)
    recolor_package(output)
    print(f"Branded presentation written to {output}")
    print(f"Slides: {len(deck.slides)}; report-derived wordmarks: {white_logo.name}, {blue_logo.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Apply the Geberit design to a pricing deck.")
    parser.add_argument("source", nargs="?", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("output", nargs="?", type=Path, default=DEFAULT_OUTPUT)
    arguments = parser.parse_args()
    add_branding(arguments.source, arguments.output)
