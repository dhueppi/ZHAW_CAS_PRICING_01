import html
import json
import math
import sys
from pathlib import Path

import fitz


INCH = 72
PAGE_W = 13.333333 * INCH
PAGE_H = 7.5 * INCH
ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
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
NAVY = "004673"
BLUE = "0A5A96"
RULE = "D9E2EB"
WHITE = "FFFFFF"
GRAY = "5B6B7A"
TEXT = "1F2A36"


def points(value):
    return float(value or 0) * INCH


def color(value, fallback=None):
    if isinstance(value, dict):
        value = value.get("color")
    if not value:
        value = fallback or WHITE
    value = str(value).replace("#", "").upper()
    value = PALETTE.get(value, value)
    if len(value) != 6:
        raise ValueError(f"Unsupported PDF color: {value}")
    return tuple(int(value[index:index + 2], 16) / 255 for index in (0, 2, 4))


def style_text(text, options):
    if isinstance(text, list):
        fragments = []
        for run in text:
            if not isinstance(run, dict):
                fragments.append(html.escape(str(run)))
                continue
            run_options = run.get("options") or {}
            content = html.escape(str(run.get("text", ""))).replace("\n", "<br/>")
            if run_options.get("bullet"):
                content = "&#8226;&nbsp;" + content
            styles = []
            if run_options.get("bold"):
                styles.append("font-weight:bold")
            if run_options.get("italic"):
                styles.append("font-style:italic")
            if run_options.get("fontSize"):
                styles.append(f"font-size:{float(run_options['fontSize']):g}pt")
            if run_options.get("color"):
                rgb = color(run_options["color"])
                styles.append("color:rgb({},{},{})".format(*(round(channel * 255) for channel in rgb)))
            if styles:
                content = f'<span style="{";".join(styles)}">{content}</span>'
            fragments.append(content)
            if run_options.get("breakLine"):
                fragments.append("<br/>")
        body = "".join(fragments)
    else:
        body = html.escape(str(text or "")).replace("\n", "<br/>")
    return body


def add_text(page, text, opts):
    placeholder = opts.get("placeholder")
    if placeholder:
        opts = {
            "kicker": {"x": 0.6, "y": 0.32, "w": 10.8, "h": 0.3, "fontSize": 11, "bold": True, "color": BLUE},
            "title": {"x": 0.6, "y": 0.62, "w": 12.1, "h": 0.85, "fontSize": 24, "bold": True, "color": BLUE},
            "source": {"x": 0.6, "y": 6.68, "w": 11.4, "h": 0.36, "fontSize": 10, "color": GRAY},
        }.get(placeholder, {})
        if placeholder == "kicker" and page._ln2_dark:
            opts = {"x": 0.8, "y": 0.7, "w": 11, "h": 0.4, "fontSize": 12, "bold": True, "color": "96B4D2"}
        elif placeholder == "title" and page._ln2_dark:
            opts = {"x": 0.8, "y": 1.2, "w": 11.7, "h": 0.8, "fontSize": 36, "bold": True, "color": WHITE}
        if not opts:
            return

    x, y = points(opts.get("x")), points(opts.get("y"))
    w, h = points(opts.get("w")), points(opts.get("h"))
    if w <= 0 or h <= 0:
        return
    shape_type = str(opts.get("shape", "")).lower()
    if shape_type:
        draw_shape(page, shape_type, opts)
    font_size = float(opts.get("fontSize", 14))
    text_color = color(opts.get("color"), TEXT)
    align = {"left": "left", "center": "center", "right": "right"}.get(opts.get("align"), "left")
    valign = opts.get("valign", "top")
    pad = opts.get("margin", 0)
    if isinstance(pad, (int, float)):
        pad_x = max(0, float(pad))
        pad_y = max(0, float(pad))
    elif isinstance(pad, list) and len(pad) == 4:
        pad_y, pad_x = max(0, float(pad[0])), max(0, float(pad[3]))
    else:
        pad_x = pad_y = 0
    rect = fitz.Rect(x + pad_x, y + pad_y, x + w - pad_x, y + h - pad_y)
    if rect.is_empty or rect.is_infinite:
        return
    body = style_text(text, opts)
    if opts.get("bold"):
        body = f"<b>{body}</b>"
    css = (
        f"div {{ font-family:Arial,sans-serif; font-size:{font_size:g}pt; "
        f"color:rgb({round(text_color[0] * 255)},{round(text_color[1] * 255)},{round(text_color[2] * 255)}); "
        f"text-align:{align}; line-height:1.08; }}"
    )
    if valign == "middle":
        line_count = max(1, body.count("<br/>") + 1)
        approximate_h = line_count * font_size * 1.2
        if approximate_h < rect.height:
            rect.y0 += (rect.height - approximate_h) / 2
    page.insert_htmlbox(rect, f"<div>{body}</div>", css=css, scale_low=0.68)


def add_image(page, opts):
    image_path = Path(opts.get("path", ""))
    if not image_path.is_file():
        raise FileNotFoundError(f"Image file not found for PDF rendering: {image_path}")
    rect = fitz.Rect(
        points(opts.get("x")), points(opts.get("y")),
        points(opts.get("x")) + points(opts.get("w")),
        points(opts.get("y")) + points(opts.get("h")),
    )
    if not rect.is_empty:
        page.insert_image(rect, filename=str(image_path), keep_proportion=True, overlay=True)


def draw_shape(page, shape_type, opts):
    x, y = points(opts.get("x")), points(opts.get("y"))
    w, h = points(opts.get("w")), points(opts.get("h"))
    fill = (opts.get("fill") or {}).get("color")
    line = opts.get("line") or {}
    line_type = str(line.get("type", "")).lower()
    stroke = None if line_type == "none" else color(line.get("color"), RULE)
    width = max(0.1, float(line.get("width", 0.7)))
    if "line" in shape_type:
        if opts.get("flipV"):
            p1, p2 = (x, y + h), (x + w, y)
        else:
            p1, p2 = (x, y), (x + w, y + h)
        page.draw_line(p1, p2, color=stroke or color(GRAY), width=width, dashes="4 3" if line.get("dashType") else None)
        if line.get("endArrowType"):
            angle = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
            size = 6
            wing1 = (p2[0] - size * math.cos(angle - 0.45), p2[1] - size * math.sin(angle - 0.45))
            wing2 = (p2[0] - size * math.cos(angle + 0.45), p2[1] - size * math.sin(angle + 0.45))
            page.draw_polyline([wing1, p2, wing2], color=stroke or color(GRAY), width=width)
        return
    fill_color = color(fill) if fill else None
    rect = fitz.Rect(x, y, x + w, y + h)
    if "ellipse" in shape_type or "oval" in shape_type or "circle" in shape_type:
        page.draw_oval(rect, color=stroke, fill=fill_color, width=width)
    elif "round" in shape_type:
        page.draw_rect(rect, color=stroke, fill=fill_color, width=width, radius=0.12)
    elif "rect" in shape_type:
        page.draw_rect(rect, color=stroke, fill=fill_color, width=width)
    else:
        raise ValueError(f"Unsupported PowerPoint shape for PDF rendering: {shape_type}")


def render_table(page, data, opts):
    x, y = points(opts.get("x")), points(opts.get("y"))
    w, h = points(opts.get("w")), points(opts.get("h"))
    if not data or w <= 0 or h <= 0:
        return
    widths = opts.get("colW") or [opts.get("w", 1) / len(data[0])] * len(data[0])
    total = sum(float(item) for item in widths) or 1
    widths = [w * float(item) / total for item in widths]
    row_h = points(opts.get("rowH", opts.get("h", 1) / len(data)))
    border = opts.get("border") or {}
    border_color = color(border.get("color"), RULE)
    border_width = max(0.25, float(border.get("pt", 0.5)))
    for row_index, row in enumerate(data):
        cell_x = x
        for col_index, cell in enumerate(row):
            cell = cell if isinstance(cell, dict) else {"text": str(cell)}
            cell_opts = cell.get("options") or {}
            cell_w = widths[col_index] if col_index < len(widths) else w / len(row)
            rect = fitz.Rect(cell_x, y + row_index * row_h, cell_x + cell_w, y + (row_index + 1) * row_h)
            fill = cell_opts.get("fill") or {}
            page.draw_rect(rect, color=border_color, fill=color(fill.get("color")) if fill.get("color") else None, width=border_width)
            margins = cell_opts.get("margin", [3, 5, 3, 5])
            if isinstance(margins, list) and len(margins) == 4:
                top, right, bottom, left = [float(item) for item in margins]
            else:
                top = right = bottom = left = 4
            text_rect = fitz.Rect(rect.x0 + left, rect.y0 + top, rect.x1 - right, rect.y1 - bottom)
            if text_rect.width > 0 and text_rect.height > 0:
                text_opts = {
                    "x": text_rect.x0 / INCH, "y": text_rect.y0 / INCH,
                    "w": text_rect.width / INCH, "h": text_rect.height / INCH,
                    "fontSize": cell_opts.get("fontSize", 11),
                    "color": cell_opts.get("color", TEXT),
                    "bold": cell_opts.get("bold", False),
                    "align": cell_opts.get("align", "left"),
                    "valign": cell_opts.get("valign", "middle"),
                    "margin": 0,
                }
                add_text(page, cell.get("text", ""), text_opts)
            cell_x += cell_w


def chart_color(options, index):
    colors = options.get("chartColors") or [BLUE, "376EAC", "96B4D2", "5B6B7A"]
    return color(colors[index % len(colors)])


def chart_title(page, options, rect):
    if options.get("showTitle") and options.get("title"):
        title_rect = fitz.Rect(rect.x0 + 2, rect.y0 + 1, rect.x1 - 2, rect.y0 + 22)
        add_text(page, options["title"], {
            "x": title_rect.x0 / INCH, "y": title_rect.y0 / INCH,
            "w": title_rect.width / INCH, "h": title_rect.height / INCH,
            "fontSize": options.get("titleFontSize", 12),
            "color": options.get("titleColor", NAVY), "bold": False,
            "align": "center", "margin": 0,
        })


def draw_legend(page, series, options, rect):
    if not options.get("showLegend", True) or len(series) < 2:
        return 0
    y = rect.y1 - 15
    x = rect.x0 + 12
    for index, item in enumerate(series):
        col = chart_color(options, index)
        page.draw_rect(fitz.Rect(x, y + 3, x + 10, y + 9), color=col, fill=col)
        label = str(item.get("name", ""))
        item_w = max(62, len(label) * 5 + 24)
        add_text(page, label, {
            "x": (x + 13) / INCH, "y": (y - 1) / INCH,
            "w": (item_w - 13) / INCH, "h": 13 / INCH,
            "fontSize": options.get("legendFontSize", 9),
            "color": options.get("legendColor", TEXT), "margin": 0,
        })
        x += item_w
    return 17


def render_bar_chart(page, series, options, rect):
    horizontal = options.get("barDir") == "bar"
    categories = series[0].get("labels", []) if series else []
    if not categories:
        return
    title_h = 24 if options.get("showTitle") else 4
    legend_h = draw_legend(page, series, options, rect)
    if horizontal:
        label_w = min(165, max(90, max(len(str(label)) for label in categories) * 4.5))
        plot = fitz.Rect(rect.x0 + label_w, rect.y0 + title_h, rect.x1 - 26, rect.y1 - legend_h - 19)
        all_values = [float(value) for item in series for value in item.get("values", [])]
        low = min(0, min(all_values, default=0))
        high = max(0, max(all_values, default=1))
        if options.get("barGrouping") == "stacked":
            high = max(1, max(sum(max(0, float(item.get("values", [])[idx])) for item in series if idx < len(item.get("values", []))) for idx in range(len(categories))))
            low = 0
        if high == low:
            high = low + 1
        ticks = 4
        for tick in range(ticks + 1):
            value = low + (high - low) * tick / ticks
            x = plot.x0 + (value - low) / (high - low) * plot.width
            page.draw_line((x, plot.y0), (x, plot.y1), color=color(RULE), width=0.5)
            add_text(page, f"{value:,.0f}", {
                "x": (x - 22) / INCH, "y": (plot.y1 + 1) / INCH, "w": 44 / INCH, "h": 12 / INCH,
                "fontSize": options.get("valAxisLabelFontSize", 8), "color": options.get("valAxisLabelColor", GRAY),
                "align": "center", "margin": 0,
            })
        group_h = plot.height / len(categories)
        clustered = options.get("barGrouping") != "stacked"
        bars_per_group = len(series) if clustered else 1
        bar_h = min(14, group_h * 0.68 / bars_per_group)
        for cat_index, label in enumerate(categories):
            cy = plot.y0 + group_h * (cat_index + 0.5)
            add_text(page, str(label), {
                "x": rect.x0 / INCH, "y": (cy - group_h * 0.44) / INCH,
                "w": (label_w - 8) / INCH, "h": (group_h * 0.88) / INCH,
                "fontSize": options.get("catAxisLabelFontSize", 9),
                "color": options.get("catAxisLabelColor", GRAY), "align": "right", "valign": "middle", "margin": 0,
            })
            if clustered:
                for series_index, item in enumerate(series):
                    values = item.get("values", [])
                    value = float(values[cat_index]) if cat_index < len(values) else 0
                    y = cy - bars_per_group * bar_h / 2 + series_index * bar_h
                    start_x = plot.x0 + (0 - low) / (high - low) * plot.width
                    end_x = plot.x0 + (value - low) / (high - low) * plot.width
                    bar_rect = fitz.Rect(min(start_x, end_x), y, max(start_x, end_x), y + bar_h * 0.78)
                    page.draw_rect(bar_rect, color=chart_color(options, series_index), fill=chart_color(options, series_index))
                    if options.get("showValue"):
                        label_x = end_x + 3 if value >= 0 else end_x - 35
                        label_color = options.get("dataLabelColor", TEXT)
                        if value < 0 and start_x - end_x >= 40:
                            label_x = end_x + 2
                            label_color = WHITE
                        add_text(page, f"{value:,.0f}", {
                            "x": label_x / INCH,
                            "y": (y - 1) / INCH, "w": 35 / INCH, "h": (bar_h + 2) / INCH,
                            "fontSize": options.get("dataLabelFontSize", 8),
                            "color": label_color, "margin": 0,
                        })
            else:
                current = 0
                for series_index, item in enumerate(series):
                    values = item.get("values", [])
                    value = max(0, float(values[cat_index])) if cat_index < len(values) else 0
                    start_x = plot.x0 + current / high * plot.width
                    current += value
                    end_x = plot.x0 + current / high * plot.width
                    bar_rect = fitz.Rect(start_x, cy - bar_h / 2, end_x, cy + bar_h / 2)
                    page.draw_rect(bar_rect, color=chart_color(options, series_index), fill=chart_color(options, series_index))
                    if options.get("showValue") and value:
                        label_color = options.get("dataLabelColor", WHITE)
                        add_text(page, f"{value:,.0f}", {
                            "x": (start_x + 2) / INCH, "y": (cy - bar_h / 2) / INCH,
                            "w": max(24, end_x - start_x - 4) / INCH, "h": bar_h / INCH,
                            "fontSize": options.get("dataLabelFontSize", 8),
                            "color": label_color, "align": "center", "valign": "middle", "margin": 0,
                        })
    else:
        plot = fitz.Rect(rect.x0 + 36, rect.y0 + title_h, rect.x1 - 10, rect.y1 - legend_h - 28)
        values = [float(value) for item in series for value in item.get("values", [])]
        low, high = min(0, min(values, default=0)), max(1, max(values, default=1))
        group_w = plot.width / len(categories)
        bar_w = min(24, group_w * 0.7 / max(1, len(series)))
        for tick in range(5):
            val = low + (high - low) * tick / 4
            y = plot.y1 - (val - low) / (high - low) * plot.height
            page.draw_line((plot.x0, y), (plot.x1, y), color=color(RULE), width=0.5)
        for cat_index, label in enumerate(categories):
            cx = plot.x0 + group_w * (cat_index + 0.5)
            add_text(page, str(label), {
                "x": (cx - group_w / 2) / INCH, "y": (plot.y1 + 2) / INCH,
                "w": group_w / INCH, "h": 22 / INCH,
                "fontSize": options.get("catAxisLabelFontSize", 8),
                "color": options.get("catAxisLabelColor", GRAY), "align": "center", "margin": 0,
            })
            for series_index, item in enumerate(series):
                vals = item.get("values", [])
                value = float(vals[cat_index]) if cat_index < len(vals) else 0
                bh = max(0, (value - low) / (high - low) * plot.height)
                bx = cx - len(series) * bar_w / 2 + series_index * bar_w
                page.draw_rect(fitz.Rect(bx, plot.y1 - bh, bx + bar_w * 0.82, plot.y1), color=chart_color(options, series_index), fill=chart_color(options, series_index))


def render_line_chart(page, series, options, rect):
    categories = series[0].get("labels", []) if series else []
    if not categories:
        return
    title_h = 24 if options.get("showTitle") else 4
    legend_h = draw_legend(page, series, options, rect)
    plot = fitz.Rect(rect.x0 + 64, rect.y0 + title_h, rect.x1 - 8, rect.y1 - legend_h - 26)
    values = [float(value) for item in series for value in item.get("values", [])]
    low = float(options.get("valAxisMinVal", min(0, min(values, default=0))))
    high = float(options.get("valAxisMaxVal", max(values, default=1)))
    if high <= low:
        high = low + 1
    for tick in range(5):
        value = low + (high - low) * tick / 4
        y = plot.y1 - (value - low) / (high - low) * plot.height
        page.draw_line((plot.x0, y), (plot.x1, y), color=color(RULE), width=0.5)
        add_text(page, f"{value:,.0f}", {
            "x": rect.x0 / INCH, "y": (y - 6) / INCH, "w": 43 / INCH, "h": 12 / INCH,
            "fontSize": options.get("valAxisLabelFontSize", 8),
            "color": options.get("valAxisLabelColor", GRAY), "align": "right", "margin": 0,
        })
    for cat_index, label in enumerate(categories):
        cx = plot.x0 + (cat_index / max(1, len(categories) - 1)) * plot.width
        add_text(page, str(label), {
            "x": (cx - 20) / INCH, "y": (plot.y1 + 3) / INCH, "w": 40 / INCH, "h": 13 / INCH,
            "fontSize": options.get("catAxisLabelFontSize", 8),
            "color": options.get("catAxisLabelColor", GRAY), "align": "center", "margin": 0,
        })
    for series_index, item in enumerate(series):
        vals = item.get("values", [])
        points = []
        for index, value in enumerate(vals):
            px = plot.x0 + (index / max(1, len(categories) - 1)) * plot.width
            py = plot.y1 - (float(value) - low) / (high - low) * plot.height
            points.append((px, py))
        if len(points) > 1:
            page.draw_polyline(points, color=chart_color(options, series_index), width=float(options.get("lineSize", 2)))
        for point in points:
            page.draw_circle(point, 2.2, color=chart_color(options, series_index), fill=chart_color(options, series_index))


def render_chart(page, chart_type, series, options):
    rect = fitz.Rect(points(options.get("x")), points(options.get("y")),
                     points(options.get("x")) + points(options.get("w")),
                     points(options.get("y")) + points(options.get("h")))
    chart_title(page, options, rect)
    type_name = str(chart_type).lower()
    if "line" in type_name or type_name in {"3", "linechart"}:
        render_line_chart(page, series, options, rect)
    elif "bar" in type_name or type_name in {"1", "barchart"}:
        render_bar_chart(page, series, options, rect)
    else:
        raise ValueError(f"Unsupported PowerPoint chart for PDF rendering: {chart_type}")


def render_slide(doc, slide_data, index, logo_white, logo_blue):
    dark = slide_data.get("masterName") == "DARK"
    page = doc.new_page(width=PAGE_W, height=PAGE_H)
    page._ln2_dark = dark
    page.draw_rect(page.rect, color=color(NAVY if dark else WHITE), fill=color(NAVY if dark else WHITE))
    for operation in slide_data.get("operations", []):
        method, args = operation["method"], operation["args"]
        if method == "addText":
            text = args[0] if args else ""
            opts = args[1] if len(args) > 1 else {}
            if index == 1 and text == "→":
                opts = dict(opts, color=WHITE)
            elif index == 1 and isinstance(text, list):
                text = [
                    dict(run, options=dict(run.get("options") or {}))
                    if isinstance(run, dict) else run
                    for run in text
                ]
                for run in text:
                    if isinstance(run, dict) and "Empfehlung an die Geschäftsleitung" in str(run.get("text", "")):
                        run["options"]["color"] = WHITE
            add_text(page, text, opts)
        elif method == "addImage":
            add_image(page, args[0])
        elif method == "addShape":
            draw_shape(page, str(args[0]), args[1])
        elif method == "addTable":
            render_table(page, args[0], args[1])
        elif method == "addChart":
            render_chart(page, args[0], args[1], args[2])
        else:
            raise ValueError(f"Unsupported slide operation for PDF rendering: {method}")
    logo = logo_white if dark else logo_blue
    if logo.exists():
        logo_rect = fitz.Rect(points(11.58), points(0.22), points(12.73), points(0.22) + 22)
        page.insert_image(logo_rect, filename=str(logo), keep_proportion=True, overlay=True)
    if not dark:
        page.draw_line((points(0.6), points(1.49)), (points(12.73), points(1.49)), color=color(RULE), width=0.6)
        add_text(page, "AquaClean Alba · Preiskonzept Hotel B2B · v2", {
            "x": 0.6, "y": 7.1, "w": 6, "h": 0.25, "fontSize": 9, "color": "AEBBC4", "margin": 0,
        })
        add_text(page, str(index + 1), {
            "x": 12.3, "y": 7.08, "w": 0.45, "h": 0.25, "fontSize": 10, "color": GRAY,
            "align": "right", "margin": 0,
        })


def main():
    if len(sys.argv) != 2:
        raise ValueError("Usage: render_pdf.py OUTPUT.pdf")
    payload = json.load(sys.stdin)
    slides = payload.get("slides")
    if not isinstance(slides, list) or not slides:
        raise ValueError("PDF input must contain a non-empty slides array")
    output = Path(sys.argv[1])
    output.parent.mkdir(parents=True, exist_ok=True)
    doc = fitz.open()
    for index, slide in enumerate(slides):
        render_slide(
            doc, slide, index,
            ASSETS / "geberit_logo_white.png",
            ASSETS / "geberit_logo_blue.png",
        )
    doc.set_metadata({
        "title": "Preiskonzept AquaClean Alba Hotel B2B v2 · Geberit Design",
        "author": "Dominic Hüppi",
        "subject": "Direkt aus dem Folienmodell gerenderte PDF-Version",
    })
    doc.save(output, garbage=4, deflate=True, deflate_fonts=True)
    print(f"Direkt gerenderte Geberit-PDF geschrieben: {output} ({len(slides)} Seiten)")


if __name__ == "__main__":
    main()
