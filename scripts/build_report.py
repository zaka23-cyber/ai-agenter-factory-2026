#!/usr/bin/env python3
"""Byg den femsidige rapport fra docs/rapport.md. Kræver reportlab og pypdf."""
from html import escape
from pathlib import Path
import re

from reportlab.graphics import renderSVG
from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/pdf'
INK = colors.HexColor('#243c32')
WIDTH = A4[0] - 92
BODY = ParagraphStyle('body', fontName='Helvetica', fontSize=10.4, leading=14.2,
                      textColor=colors.HexColor('#202823'), spaceAfter=8, alignment=TA_LEFT)
H1 = ParagraphStyle('title', parent=BODY, fontName='Helvetica-Bold', fontSize=22, leading=26, spaceAfter=12)
H2 = ParagraphStyle('heading', parent=BODY, fontName='Helvetica-Bold', fontSize=14, leading=18, spaceBefore=5, spaceAfter=9)
CELL = ParagraphStyle('cell', parent=BODY, fontSize=9.6, leading=12.4, spaceAfter=0)
BULLET = ParagraphStyle('bullet', parent=BODY, leftIndent=10, firstLineIndent=-10)


def inline(text):
    text = escape(text)
    return re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)',
                  lambda m: f'<link href="{m[2]}" color="#285d48"><u>{m[1]}</u></link>', text)


def architecture():
    d = Drawing(WIDTH, 195)

    def box(x, y, w, h, lines, fill='#edf2e8'):
        d.add(Rect(x, y, w, h, rx=4, fillColor=colors.HexColor(fill), strokeColor=INK, strokeWidth=.6))
        for i, line in enumerate(lines):
            d.add(String(x+w/2, y+h/2+(len(lines)-1)*6-i*12-3, line,
                         fontName='Helvetica', fontSize=9, fillColor=INK, textAnchor='middle'))

    def arrow(x1, y1, x2, y2):
        d.add(Line(x1, y1, x2, y2, strokeColor=INK, strokeWidth=.8))
        if x1 == x2:
            delta = 4 if y2 < y1 else -4
            points = [x2,y2,x2-3,y2+delta,x2+3,y2+delta]
        else:
            delta = -4 if x2 > x1 else 4
            points = [x2,y2,x2+delta,y2-3,x2+delta,y2+3]
        d.add(Polygon(points, fillColor=INK, strokeColor=INK))

    box(0,151,134,36,['Bruger','idé og godkendelse'])
    box(185,151,134,36,['GitHub','issues, labels og PR'])
    box(370,151,133,36,['Gennemgang','manuel merge'])
    arrow(134,169,185,169); arrow(319,169,370,169)
    box(0,84,134,40,['n8n','fire workflows'])
    box(185,84,134,40,['Runner på Mac','kø, Git og frist'])
    box(370,84,133,40,['Ny testcontainer','uden netværk og login'])
    arrow(252,151,252,124); arrow(134,104,185,104); arrow(319,104,370,104)
    arrow(67,151,67,124)
    box(0,14,134,40,['Claude Sonnet 4.6','specifikationsforslag'])
    box(185,14,134,40,['Codex-container','projektkopi og diff'])
    box(370,14,133,40,['Modelgateway','kun gpt-6.2-sol'])
    arrow(67,84,67,54); arrow(252,84,252,54); arrow(319,34,370,34)
    return d


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor('#d2dcd4'))
    canvas.line(46, 39, A4[0]-46, 39)
    canvas.setFillColor(INK)
    canvas.setFont('Helvetica', 8.5)
    canvas.drawString(46, 26, 'AI-agenter E2026  |  Rapportudkast til egen gennemgang')
    canvas.drawRightString(A4[0]-46, 26, f'{doc.page} / 5')
    canvas.restoreState()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    lines = (ROOT / 'docs/rapport.md').read_text().splitlines()
    story = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line == '<!-- side -->':
            story.append(PageBreak())
        elif line == '<!-- arkitektur -->':
            story.extend([architecture(), Spacer(1, 10)])
        elif line.startswith('# '):
            story.append(Paragraph(inline(line[2:]), H1))
        elif line.startswith('## '):
            story.append(Paragraph(inline(line[3:]), H2))
        elif line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                parts = [v.strip() for v in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-+:?', p) for p in parts):
                    rows.append([Paragraph(inline(p), CELL) for p in parts])
                i += 1
            widths = [120, WIDTH-120] if len(rows[0]) == 2 else [70, 165, 80, WIDTH-315]
            table = Table(rows, colWidths=widths, repeatRows=1, hAlign='LEFT')
            table.setStyle(TableStyle([
                ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e4ede3')),
                ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f6f7f3')]),
                ('VALIGN',(0,0),(-1,-1),'TOP'),
                ('TOPPADDING',(0,0),(-1,-1),5), ('BOTTOMPADDING',(0,0),(-1,-1),5),
                ('LINEBELOW',(0,0),(-1,0),.5,INK),
            ]))
            story.extend([table, Spacer(1,10)])
            continue
        elif line.startswith('- '):
            story.append(Paragraph('- '+inline(line[2:]), BULLET))
        else:
            para = [line]
            while i+1 < len(lines) and lines[i+1].strip() and not lines[i+1].startswith(('#','|','<!--','- ')):
                i += 1
                para.append(lines[i].strip())
            story.append(Paragraph(inline(' '.join(para)), BODY))
        i += 1
    pdf = OUT / 'rapport.pdf'
    doc = SimpleDocTemplate(str(pdf), pagesize=A4, rightMargin=46, leftMargin=46,
                            topMargin=42, bottomMargin=52, title='Softwarefabrik med skak som testcase',
                            author='Rapportudkast udarbejdet med Codex', pageCompression=1)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    count = len(PdfReader(pdf).pages)
    if count != 5:
        raise SystemExit(f'Rapporten har {count} sider; forventet præcis 5. Kontroller layoutet.')
    renderSVG.drawToFile(architecture(), str(OUT / 'arkitektur.svg'))
    print(f'Bygget {pdf.name}: {count} sider. Render og gennemgå før aflevering.')


if __name__ == '__main__':
    main()
