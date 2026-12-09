#!/usr/bin/env python3
"""Genera el informe final de la Actividad N.º 7 sobre la plantilla institucional UTM.

- Carátula: se reutiliza tal cual el XML de la primera página de la plantilla
  (logotipos, imagen HCI, iconos, pie «UTM Unidos / HCI - UTM Online»), sustituyendo
  solo los textos de la actividad anterior por los datos de esta actividad.
- Páginas siguientes: encabezado y pie reales con los mismos logotipos de la plantilla
  y numeración automática.
- Contenido: datos reales de informes/resumen-resultados.json, scripts/contrast.js,
  informes/datos-informe.json y capturas de evidencias/.

Uso:  python3 scripts/build_informe_utm.py [ruta/plantilla.docx]
Salida: informes/Actividad_7_Angie_Travez.docx y .pdf (LibreOffice).
Solo usa la biblioteca estándar de Python, pandoc no es necesario.
"""
import json
import re
import struct
import subprocess
import sys
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
TPL = Path(ARGS[0]) if ARGS else ROOT / 'Actividad_6.docx'
EV = ROOT / 'evidencias'
OUT = ROOT / 'informes' / 'Actividad_7_Angie_Travez.docx'

datos = json.loads((ROOT / 'informes/datos-informe.json').read_text(encoding='utf8'))
res = json.loads((ROOT / 'informes/resumen-resultados.json').read_text(encoding='utf8'))
contraste = json.loads(subprocess.run(
    ['node', '-e', "process.stdout.write(JSON.stringify(require('./scripts/contrast').compute()))"],
    cwd=ROOT, check=True, capture_output=True, text=True).stdout)

NGROK = datos.get('ngrokUrl')
REPO = datos.get('repoUrl')
if not NGROK or not REPO:
    if '--borrador' not in sys.argv:
        sys.exit('Faltan ngrokUrl o repoUrl en informes/datos-informe.json (use --borrador para una vista previa).')
    NGROK = NGROK or 'https://PENDIENTE.ngrok-free.app/'

# ----------------------------------------------------------------------------- plantilla
zin = zipfile.ZipFile(TPL)
doc = zin.read('word/document.xml').decode('utf8')
head, body = doc[:doc.index('<w:body>') + 8], doc[doc.index('<w:body>') + 8:]
elems = [m.group(0) for m in re.finditer(r'<w:(p|tbl)[ >].*?</w:\1>', body, re.S)]
text_of = lambda x: re.sub(r'<[^>]+>', '', x)
i_act = next(i for i, e in enumerate(elems) if 'Actividad # 6' in text_of(e))
cover = elems[:i_act]
tpl_sect = re.search(r'<w:sectPr>.*?</w:sectPr>', body, re.S).group(0)
i_unidos = next(i for i in range(i_act, len(elems)) if 'r:embed="rId11"' in elems[i])
footer_unidos = elems[i_unidos]
footer_num = elems[i_unidos + 1]
header_logo, header_slogan = cover[0], cover[1]

# --- textos de la carátula
underscores = '___________________________________ '
nuevos = ['Angie Julieth Travez Muñoz', 'Profesor: Ing. Wilson Intriago', 'Unidad 2  ·  Actividad N.º 7']
out_cover = []
for e in cover:
    t = text_of(e)
    if t.strip() == 'Estudiantes:':
        e = e.replace('>Estudiantes: <', '>Estudiante: <')
    elif t == underscores:
        e = e.replace(underscores, nuevos.pop(0))
    elif t.startswith('Fecha de entrega:'):
        e = e.replace('>Fecha de entrega: <', '>Fecha de realización: <').replace('_____________del 2026', '8 de diciembre de 2026')
    elif e.startswith('<w:tbl>'):
        e = e.replace('w:val="ffffff"', 'w:val="000000"').replace('>Semestre<', '>Semestre / Paralelo<') \
             .replace('>Quinto<', '>Quinto / A<').replace('>Semestre <', '>Semestre / Paralelo <').replace('>Quinto <', '>Quinto / A <')
    out_cover.append(e)
assert not nuevos, 'No se encontraron las líneas de estudiantes en la plantilla'
cover = out_cover
# Tema y proyecto en los dos párrafos vacíos que siguen a la tabla de la carátula
i_tbl = next(i for i, e in enumerate(cover) if e.startswith('<w:tbl>'))
CUB = [('Tema: ', 'Construcción del front-end – Prototipo (aplicación de tus sueños) acorde a principios WCAG 2.2.'),
       ('Proyecto: ', 'FríoControl Pro')]
for k, (lab, val) in zip((i_tbl + 1, i_tbl + 2), CUB):
    assert text_of(cover[k]).strip() == '' and 'r:embed' not in cover[k]
    r = lambda t, b: (f'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:cs="Arial" w:eastAsia="Arial" w:hAnsi="Arial"/>' + ('<w:b/><w:bCs/>' if b else '')
                      + f'<w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr><w:t xml:space="preserve">{t}</w:t></w:r>')
    cover[k] = ('<w:p><w:pPr><w:spacing w:before="80" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="856" w:right="1000"/>'
                f'<w:jc w:val="left"/></w:pPr>{r(lab, True)}{r(val, False)}</w:p>')
# Se reduce el espacio previo a «HCI - UTM Online» para que la carátula siga ocupando una sola página
cover[-1] = re.sub(r'w:before="[\d.]+"', 'w:before="150"', cover[-1], count=1)

# ----------------------------------------------------------------------------- utilidades XML
FONT = '<w:rFonts w:ascii="Arial" w:cs="Arial" w:eastAsia="Arial" w:hAnsi="Arial"/>'
rels_extra, media_extra = [], {}
_rid = [100]
_pid = [1000]


def new_rid():
    _rid[0] += 1
    return f'rId{_rid[0]}'


def link_rid(url):
    rid = new_rid()
    rels_extra.append(f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="{escape(url)}" TargetMode="External"/>')
    return rid


def rpr(b=False, i=False, sz=21, color='000000', u=False):
    return (f'<w:rPr>{FONT}' + ('<w:b/><w:bCs/>' if b else '') + ('<w:i/><w:iCs/>' if i else '')
            + f'<w:color w:val="{color}"/>' + ('<w:u w:val="single"/>' if u else '') + f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/></w:rPr>')


def runs(text, sz=21, b=False, i=False, color='000000'):
    """Texto con **negrita** y [enlace](url)."""
    out = []
    for tok in re.split(r'(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))', text):
        if not tok:
            continue
        m = re.fullmatch(r'\[([^\]]+)\]\(([^)]+)\)', tok)
        if m:
            out.append(f'<w:hyperlink r:id="{link_rid(m.group(2))}" w:history="1"><w:r>{rpr(b, i, sz, "0B4FA8", True)}'
                       f'<w:t xml:space="preserve">{escape(m.group(1))}</w:t></w:r></w:hyperlink>')
        elif tok.startswith('**'):
            out.append(f'<w:r>{rpr(True, i, sz, color)}<w:t xml:space="preserve">{escape(tok[2:-2])}</w:t></w:r>')
        else:
            out.append(f'<w:r>{rpr(b, i, sz, color)}<w:t xml:space="preserve">{escape(tok)}</w:t></w:r>')
    return ''.join(out)


def p(text='', sz=21, b=False, i=False, jc='both', before=0, after=100, keep=False, ind=None, inner=None, line=264, color='000000', page_break=False):
    ppr = '<w:pPr>' + ('<w:keepNext/>' if keep else '') + ('<w:pageBreakBefore/>' if page_break else '') \
        + f'<w:spacing w:before="{before}" w:after="{after}" w:line="{line}" w:lineRule="auto"/>' \
        + (ind or '') + f'<w:jc w:val="{jc}"/></w:pPr>'
    return f'<w:p>{ppr}{inner if inner is not None else runs(text, sz, b, i, color)}</w:p>'


def h1(text, page_break=False):
    return p(text, sz=26, b=True, jc='left', before=120, after=100, keep=True, color='1F3A5F', page_break=page_break)


def h2(text):
    return p(text, sz=22, b=True, jc='left', before=100, after=60, keep=True, color='1F3A5F')


def bullet(text, sz=21):
    return p('•\t' + text, sz=sz, jc='left', after=40, ind='<w:tabs><w:tab w:val="left" w:pos="360"/></w:tabs><w:ind w:left="360" w:hanging="300"/>')


EMU = 914400


def image(file, width_in):
    path = EV / file
    w, h = struct.unpack('>II', path.read_bytes()[16:24])
    if file not in media_extra:
        rid = new_rid()
        media_extra[file] = rid
        rels_extra.append(f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/ev_{file}"/>')
    rid = media_extra[file]
    cx, cy = int(width_in * EMU), int(width_in * EMU * h / w)
    _pid[0] += 1
    n = _pid[0]
    return (f'<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="{n}" name="Figura {n}" descr="{escape(file)}"/>'
            '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
            f'<pic:nvPicPr><pic:cNvPr id="{n}" name="{escape(file)}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
            '<a:ln w="6350"><a:solidFill><a:srgbClr val="A6A6A6"/></a:solidFill></a:ln></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>')


_fig = [0]


def caption(text):
    _fig[0] += 1
    return p(f'**Figura {_fig[0]}.** {text}', sz=17, i=False, jc='center', before=40, after=120, line=240, color='333333')


def figure(file, width_in, cap):
    return p(inner=image(file, width_in), jc='center', before=60, after=0, keep=True) + caption(cap)


NOBORDER = '<w:tblBorders>' + ''.join(f'<w:{s} w:val="nil"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV')) + '</w:tblBorders>'
TW = 10080  # ancho útil en twips (márgenes de la plantilla)


def grid(items, cols=2, gap_in=0.12):
    """Rejilla de figuras sin bordes: items = [(archivo, pie), ...]."""
    col_tw = TW // cols
    width_in = col_tw / 1440 - gap_in
    rows = []
    for k in range(0, len(items), cols):
        cells = []
        for file, cap in items[k:k + cols]:
            cells.append(f'<w:tc><w:tcPr><w:tcW w:w="{col_tw}" w:type="dxa"/></w:tcPr>'
                         + p(inner=image(file, width_in), jc='center', before=40, after=0, keep=False) + caption(cap) + '</w:tc>')
        while len(cells) < cols:
            cells.append(f'<w:tc><w:tcPr><w:tcW w:w="{col_tw}" w:type="dxa"/></w:tcPr>{p()}</w:tc>')
        rows.append('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + ''.join(cells) + '</w:tr>')
    return (f'<w:tbl><w:tblPr><w:tblW w:w="{TW}" w:type="dxa"/><w:jc w:val="center"/>{NOBORDER}<w:tblLayout w:type="fixed"/>'
            '<w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr>'
            '<w:tblGrid>' + ''.join(f'<w:gridCol w:w="{col_tw}"/>' for _ in range(cols)) + '</w:tblGrid>' + ''.join(rows) + '</w:tbl>')


_tab = [0]


def table(title, header, rows, widths, sz=17):
    _tab[0] += 1
    border = '<w:tblBorders>' + ''.join(f'<w:{s} w:val="single" w:sz="4" w:color="8C8C8C"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV')) + '</w:tblBorders>'
    total = sum(widths)
    widths = [int(w * TW / total) for w in widths]

    together = len(rows) <= 12  # las tablas cortas no se dividen entre páginas

    def row(cells, head=False, keep=False):
        tcs = []
        for c, w in zip(cells, widths):
            shd = '<w:shd w:val="clear" w:color="auto" w:fill="1F3A5F"/>' if head else ''
            tcs.append(f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{shd}</w:tcPr>'
                       + p(c, sz=sz, b=head, jc='left', after=0, line=240, color='FFFFFF' if head else '000000', keep=keep) + '</w:tc>')
        trpr = '<w:trPr><w:cantSplit/>' + ('<w:tblHeader/>' if head else '') + '</w:trPr>'
        return f'<w:tr>{trpr}{"".join(tcs)}</w:tr>'
    cap = p(f'**Tabla {_tab[0]}.** {title}', sz=17, jc='left', before=100, after=40, keep=True, color='333333')
    return cap + (f'<w:tbl><w:tblPr><w:tblW w:w="{TW}" w:type="dxa"/>{border}<w:tblLayout w:type="fixed"/>'
                  '<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>'
                  '<w:tblGrid>' + ''.join(f'<w:gridCol w:w="{w}"/>' for w in widths) + '</w:tblGrid>'
                  + row(header, True, together) + ''.join(row(r, keep=together and k < len(rows) - 1) for k, r in enumerate(rows)) + '</w:tbl>') + p(after=40, sz=8, line=240)


fmt = lambda n: f'{n:.2f}'.replace('.', ',')

# ----------------------------------------------------------------------------- datos derivados
P = res['pruebas']
A = res['axe']
LH = res.get('lighthouse', {})
lh_a11y = sorted({v['puntuaciones']['accessibility'] for v in LH.values()})
GRUPOS = [
    ('Inicio de sesión, validación de credenciales y cierre de sesión', ['01', '02', '03', '03b', '04', '04b', '23']),
    ('Gestión de clientes: registro, validación, edición, búsqueda y eliminación', ['06', '06b', '07', '08', '09']),
    ('Registro de servicios, persistencia y actualización del panel', ['10', '11', '12', '12b', '15']),
    ('Historial: filtros, búsqueda, detalle, cambio de estado y eliminación', ['13', '13b', '14', '14b']),
    ('Navegación por menú, teclado, enlace de salto, foco y diálogos', ['05', '19', '20', '21', '21b', '22']),
    ('Modo claro y oscuro con persistencia', ['16', '17', '18', '18b']),
    ('Diseño responsivo (320 a 1440 px), texto al 200 % y movimiento reducido', ['24', '24b', '27', '28', '28b']),
    ('Auditoría axe-core y contraste en ambos temas', ['25', '26']),
]
filas_pruebas, suma = [], 0
for nombre, ids in GRUPOS:
    ts = [f for f in P['filas'] if f['title'].split(' ')[0] in ids]
    ok = sum(f['status'] == 'passed' for f in ts)
    suma += len(ts)
    filas_pruebas.append([nombre, str(len(ts)), f'{ok} aprobadas' if ok == len(ts) else f'{ok}/{len(ts)}'])
assert suma == P['total'], (suma, P['total'])

pick = lambda tema, d: next(r for r in contraste if r['tema'] == tema and r['desc'] == d)
C_KEYS = ['Texto principal sobre tarjetas', 'Texto secundario sobre fondo de página', 'Enlaces sobre tarjetas',
          'Texto de botón principal', 'Mensajes de error junto a campos', 'Texto del menú lateral',
          'Borde de campos de formulario vs. fondo', 'Indicador de foco vs. fondo de página']
filas_contraste = []
for k in C_KEYS:
    c, o = pick('claro', k), pick('oscuro', k)
    ok = c['ratio'] >= c['min'] and o['ratio'] >= o['min']
    filas_contraste.append([k, f"{fmt(c['ratio'])}:1", f"{fmt(o['ratio'])}:1", f"{c['min']:g}:1".replace('.', ','), 'Cumple' if ok else 'No cumple'])
n_ok = sum(r['ratio'] >= r['min'] for r in contraste)
min_texto = min(r['ratio'] for r in contraste if r['min'] == 4.5)

# ----------------------------------------------------------------------------- contenido
B = []
add = B.append

# 1. Introducción
add(h1('1. Introducción y descripción del prototipo'))
add(p('La accesibilidad web consiste en diseñar interfaces que puedan ser percibidas, comprendidas y utilizadas por todas las personas, incluidas quienes tienen discapacidades visuales, motoras, auditivas o cognitivas. Las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2 del W3C son la referencia internacional para lograrlo. En esta actividad se construyó el front-end de un prototipo funcional, «la aplicación de mis sueños», aplicando de forma verificable sus cuatro principios.'))
add(h2('Objetivo general'))
add(p('Desarrollar el prototipo front-end de FríoControl Pro con al menos tres interfaces funcionales, aplicando los principios y criterios de nivel A y AA de WCAG 2.2, y comprobar su accesibilidad y funcionamiento mediante pruebas reales y un despliegue público con Ngrok.'))
add(h2('Descripción y problema que resuelve'))
add(p('**FríoControl Pro** es una aplicación web para gestionar un taller de servicios técnicos de refrigeración, climatización y electrodomésticos. Muchos talleres pequeños registran sus órdenes en cuadernos u hojas sueltas, lo que provoca pérdida de información, dificultad para conocer el historial de un equipo y falta de seguimiento de los trabajos pendientes. El prototipo centraliza en un solo lugar los clientes, las órdenes de servicio y su estado, con una interfaz que también puede utilizar personal técnico con baja visión, que navega solo con teclado o que trabaja desde el teléfono móvil.'))
add(h2('Tecnologías utilizadas'))
add(table('Tecnologías del prototipo y de las pruebas.', ['Tecnología', 'Uso en el proyecto'], [
    ['HTML5 semántico', 'Estructura de las cinco vistas con puntos de referencia, formularios nativos, tablas y diálogos.'],
    ['CSS3 (variables, Grid, Flexbox, consultas de contenedor)', 'Diseño responsivo, modo claro y oscuro mediante variables de color y foco visible.'],
    ['JavaScript (sin frameworks)', 'Validación de formularios, búsqueda, filtros, diálogos, cambio de tema y lógica de cada vista.'],
    ['LocalStorage', 'Persistencia de clientes, servicios, sesión simulada y preferencia de tema en el navegador.'],
    ['Node.js', 'Servidor local que publica únicamente la carpeta public/ en el puerto 8080.'],
    ['Playwright, axe-core, html-validate, Lighthouse', 'Pruebas funcionales y de accesibilidad automatizadas, validación de HTML y auditoría.'],
    ['Ngrok', 'Túnel HTTPS que expone el servidor local mediante un enlace público.'],
], [3, 7]))
add(h2('Funcionalidades principales'))
for t in ['**Inicio de sesión** con validación, mostrar u ocultar la contraseña y credenciales de demostración visibles.',
          '**Panel de control** con indicadores calculados a partir de los datos registrados y accesos rápidos.',
          '**Gestión de clientes:** registrar, editar, buscar y eliminar con confirmación.',
          '**Registro de servicios técnicos** con nueve campos validados y aviso de registro correcto.',
          '**Historial de servicios** con búsqueda, filtro por estado, detalle, cambio de estado y eliminación.',
          'En todas las vistas: **modo claro y oscuro** persistente, menú adaptable a móviles y enlace para saltar al contenido.']:
    add(bullet(t))

# 2. Interfaces
add(h1('2. Interfaces desarrolladas', page_break=True))
add(p('El prototipo tiene cinco interfaces conectadas por un menú principal idéntico en todas las vistas internas. Las capturas se obtuvieron del prototipo en ejecución con Playwright (1440 × 900 px).', after=60))
add(grid([
    ('01-login-claro.png', 'Inicio de sesión: acceso con correo y contraseña, validación de campos y botón para rellenar las credenciales de demostración.'),
    ('03-dashboard-claro.png', 'Panel de control: resumen de clientes, servicios pendientes y completados, servicios recientes y accesos rápidos.'),
    ('05-clientes-claro.png', 'Gestión de clientes: formulario de registro y edición, buscador y listado con acciones de editar y eliminar.'),
    ('07-servicios-claro.png', 'Registro de servicios técnicos: orden con cliente, equipo, falla, tipo de servicio, fecha, estado y observaciones.'),
    ('11-historial-claro.png', 'Historial de servicios: listado de órdenes con búsqueda, filtro por estado y acciones de detalle y eliminación.'),
    ('21-historial-detalle.png', 'Historial: diálogo de detalle de una orden, desde donde se actualiza su estado.'),
]))

# 3. WCAG
add(h1('3. Aplicación de los principios WCAG 2.2', page_break=True))
add(p('WCAG 2.2 organiza sus criterios en cuatro principios. A continuación se explica cómo se aplicó cada uno en FríoControl Pro. Se revisaron los 55 criterios de nivel A y AA: 43 cumplen con evidencia y 12 no aplican porque el prototipo no contiene ese tipo de contenido (por ejemplo, audio o vídeo).'))
add(h2('Perceptible'))
add(p('La información debe poder percibirse por más de un sentido. Todo el texto es texto real con contraste verificado (58 combinaciones de color en ambos temas; la menor relación para texto es ' + fmt(min_texto) + ':1, superior al mínimo de 4,5:1). Los estados de los servicios no dependen solo del color: cada insignia combina icono y texto («Pendiente», «Completado»). El logotipo informativo tiene texto alternativo y las imágenes decorativas usan alt="" para que el lector de pantalla las omita. El diseño se reorganiza hasta 320 px de ancho y admite el texto al 200 % sin pérdida de contenido.'))
add(h2('Operable'))
add(p('Todas las funciones se pueden usar con teclado (Tab, Shift+Tab, Enter, Espacio y Escape). El primer elemento enfocable es el enlace «Saltar al contenido principal». El foco se muestra con un contorno de 3 px (azul en modo claro y amarillo en modo oscuro) y no queda oculto bajo la cabecera fija (criterio 2.4.11, nuevo en WCAG 2.2). Los botones, enlaces y campos miden al menos 44 × 44 px, por encima de los 24 × 24 px exigidos por el criterio 2.5.8. No existen límites de tiempo ni animaciones que destellen.'))
add(h2('Comprensible'))
add(p('Las páginas declaran el idioma español (lang="es"). Cada campo tiene una etiqueta visible, indica si es obligatorio y muestra una ayuda con un ejemplo. Los errores se explican junto al campo y en un resumen que recibe el foco, indicando cómo corregirlos. La navegación y los nombres de las acciones son idénticos en todas las vistas. Toda eliminación pide confirmación. El formulario de servicios ofrece reutilizar el último equipo del cliente para no volver a escribirlo (3.3.7, Entrada redundante) y el inicio de sesión permite pegar la contraseña y usar gestores de contraseñas (3.3.8, Autenticación accesible).'))
add(h2('Robusto'))
add(p('El código usa elementos HTML nativos (button, dialog, fieldset, table, label), validados con html-validate sin errores. ARIA se usa solo donde aporta información: aria-invalid y aria-describedby en los errores, aria-expanded en el menú móvil, aria-pressed en el selector de tema y aria-current en la página activa. Los avisos dinámicos se anuncian mediante regiones role="status".'))
add(table('Criterios WCAG 2.2 aplicados, evidencia y resultado de la comprobación.', ['Criterio WCAG 2.2', 'Implementación realizada', 'Evidencia', 'Resultado'], [
    ['1.1.1 Contenido no textual (A)', 'Texto alternativo en el logotipo; alt="" en imágenes decorativas; iconos SVG ocultos al lector.', 'axe-core (image-alt, svg-img-alt)', 'Cumple'],
    ['1.3.1 Información y relaciones (A)', 'header, nav, main, footer; h1 → h2 → h3; label, fieldset/legend; tablas con caption y th.', 'html-validate; axe-core', 'Cumple'],
    ['1.4.1 Uso del color (A)', 'Estados con icono y texto; errores con icono y mensaje; enlaces subrayados.', 'Figuras 5 y 15', 'Cumple'],
    ['1.4.3 Contraste mínimo (AA)', f'Paleta con variables CSS; {n_ok} de {len(contraste)} combinaciones cumplen.', 'scripts/contrast.js; axe color-contrast', 'Cumple'],
    ['1.4.10 Reajuste del contenido (AA)', 'Diseño adaptable sin desplazamiento horizontal a 320 px.', 'Prueba 24 en 6 anchos; figuras 11 a 14', 'Cumple'],
    ['1.4.11 Contraste no textual (AA)', 'Bordes de campos ≥ 4,27:1; indicador de foco ≥ 6,15:1.', 'scripts/contrast.js', 'Cumple'],
    ['2.1.1 Teclado (A)', 'Solo controles nativos; Escape cierra menú y diálogos.', 'Pruebas 19, 21b y 22', 'Cumple'],
    ['2.4.1 Evitar bloques (A)', 'Enlace «Saltar al contenido principal».', 'Prueba 20; figura 9', 'Cumple'],
    ['2.4.2 Titulado de páginas (A)', 'Título único en cada vista: «Vista — FríoControl Pro».', 'Prueba 05', 'Cumple'],
    ['2.4.7 Foco visible (AA)', 'Contorno de 3 px con halo en ambos temas.', 'Prueba 21; figuras 9 y 10', 'Cumple'],
    ['2.4.11 Foco no oculto (AA, nuevo)', 'scroll-padding igual a la altura de la cabecera fija.', 'Prueba 21', 'Cumple'],
    ['2.5.8 Tamaño del objetivo (AA, nuevo)', 'Controles de al menos 44 × 44 px.', 'Prueba 24 (5 vistas, 6 anchos)', 'Cumple'],
    ['3.1.1 Idioma de la página (A)', 'lang="es" en las cinco vistas.', 'axe html-has-lang', 'Cumple'],
    ['3.2.3 Navegación coherente (AA)', 'Cabecera y menú idénticos en todas las vistas internas.', 'Prueba 05', 'Cumple'],
    ['3.3.1 y 3.3.3 Errores y sugerencias (A/AA)', 'Mensaje junto al campo, aria-invalid y resumen enlazado con instrucciones de corrección.', 'Pruebas 02, 03, 06b y 11; figuras 15 y 16', 'Cumple'],
    ['3.3.2 Etiquetas o instrucciones (A)', 'Etiquetas visibles, «(obligatorio)» y ejemplos.', 'axe label; figura 3', 'Cumple'],
    ['3.3.7 Entrada redundante (A, nuevo)', 'Reutilización del último equipo del cliente; datos conservados tras un error.', 'Prueba 12b', 'Cumple'],
    ['3.3.8 Autenticación accesible (AA, nuevo)', 'Se permite pegar y autocompletar; sin CAPTCHA.', 'Pruebas 04 y 04b', 'Cumple'],
    ['4.1.2 Nombre, función y valor (A)', 'Controles nativos; aria-expanded, aria-pressed, aria-current.', f'axe-core: {A["violaciones"]} violaciones', 'Cumple (automático)*'],
    ['4.1.3 Mensajes de estado (AA)', 'Avisos de éxito y recuentos en role="status".', 'Pruebas 06 y 16', 'Cumple (automático)*'],
], [2.4, 3.7, 2.3, 1.3], sz=16))
add(p('* Comprobado con herramientas automáticas. La verificación con lectores de pantalla reales (NVDA, VoiceOver) queda como comprobación recomendada; por eso no se declara una certificación oficial de conformidad.', sz=17, i=True, jc='left', after=60))

# 4. Evidencias de accesibilidad
add(h1('4. Evidencias de accesibilidad'))
add(h2('Modo claro y modo oscuro'))
add(p('El botón «Modo oscuro / Modo claro» de la cabecera cambia el tema, anuncia el cambio y guarda la preferencia. Si no hay preferencia guardada se respeta la configuración del sistema operativo.', after=40))
add(grid([('03-dashboard-claro.png', 'Panel de control en modo claro.'),
          ('04-dashboard-oscuro.png', 'Panel de control en modo oscuro.')]))
add(h2('Navegación mediante teclado e indicador de foco visible'))
add(grid([('22-teclado-enlace-salto.png', 'Primera pulsación de Tab: aparece el enlace «Saltar al contenido principal».'),
          ('23-teclado-foco-menu.png', 'Foco visible al recorrer el menú con Tab: contorno de 3 px con halo sobre «Gestión de clientes».')]))
add(h2('Diseño responsivo en dispositivos móviles'))
add(grid([('26-movil-dashboard.png', 'Panel a 375 px.'),
          ('27-movil-menu-abierto.png', 'Menú móvil desplegado (aria-expanded).'),
          ('28-movil-historial.png', 'Historial como tarjetas a 375 px.'),
          ('30-movil-320-login-oscuro.png', 'Inicio de sesión a 320 px, modo oscuro.')], cols=4))
add(h2('Contraste entre texto y fondo'))
add(p(f'La relación de contraste se calculó con la fórmula de luminancia relativa de WCAG sobre los colores definidos en las variables CSS de ambos temas: **{n_ok} de {len(contraste)} combinaciones cumplen**. Además, la regla color-contrast de axe-core no detectó violaciones en las vistas renderizadas. Valores representativos:', after=40))
add(table('Resultados reales de contraste (modo claro y modo oscuro).', ['Elemento', 'Modo claro', 'Modo oscuro', 'Mínimo', 'Resultado'], filas_contraste, [4.2, 1.4, 1.4, 1.1, 1.3]))
add(h2('Etiquetas semánticas, encabezados, formularios y textos alternativos'))
add(p('Cada vista tiene la estructura header (cabecera con marca y acciones), nav (menú principal con aria-current en la página activa), main (contenido) y footer. Hay un único h1 por página, seguido de h2 para cada sección y h3 para subsecciones, sin saltos de nivel. Todos los campos tienen un elemento label asociado; los grupos (por ejemplo, «Tipo de servicio») usan fieldset y legend, y las ayudas se vinculan con aria-describedby. Las tablas incluyen caption y encabezados th. El logotipo de la pantalla de acceso tiene el texto alternativo «FríoControl Pro», mientras que la ilustración y los iconos decorativos usan alt="" o aria-hidden="true". El HTML de las cinco vistas se validó con html-validate sin errores.'))

# 5. Funcionalidad
add(h1('5. Funcionalidad y validación de formularios'))
add(p('Los formularios combinan la validación nativa de HTML5 con mensajes propios en JavaScript. Al enviar un formulario incompleto: (1) aparece arriba un resumen «Hay N errores en el formulario» que recibe el foco y enlaza a cada campo; (2) cada campo con error se marca con borde, icono y un mensaje específico que explica cómo corregirlo (por ejemplo, «Escriba al menos 10 caracteres explicando el problema»); (3) el campo recibe aria-invalid="true" para que el lector de pantalla anuncie el error; (4) lo ya escrito se conserva. Al corregir y enviar de nuevo se muestra un aviso de éxito en una región role="status" y el registro aparece en el listado.', after=40))
add(grid([('16-clientes-errores.png', 'Formulario de clientes con errores: resumen enlazado y mensajes junto a cada campo.'),
          ('13-login-errores.png', 'Inicio de sesión con campos vacíos: errores específicos y foco en el resumen.'),
          ('17-clientes-exito.png', 'Registro exitoso de un cliente: aviso de confirmación y cliente añadido al listado.'),
          ('15-servicios-exito.png', 'Registro exitoso de una orden de servicio con su código asignado.')]))
add(h2('Botones y enlaces'))
add(p('Todos los botones ejecutan su acción: registrar, editar, eliminar (con diálogo de confirmación que se puede cancelar con Escape), filtrar, ver detalle, cambiar estado, mostrar contraseña, cambiar tema, abrir el menú móvil y cerrar sesión. Los enlaces del menú, los accesos rápidos del panel, los enlaces contextuales y el enlace de salto llevan a su destino. Las pruebas automatizadas los accionan uno por uno.', after=40))
add(grid([('19-dialogo-confirmacion.png', 'Diálogo de confirmación antes de eliminar un cliente.'),
          ('20-historial-filtro-pendiente.png', 'Historial filtrado por el estado «Pendiente».')]))
add(h2('Resultados de las pruebas'))
add(table(f'Pruebas funcionales y de accesibilidad automatizadas (Playwright {P["version"]}, Chromium). Ejecución final: 8 de diciembre de 2026.',
          ['Área comprobada', 'Pruebas', 'Resultado'], filas_pruebas + [['**Total**', f'**{P["total"]}**', f'**{P["aprobadas"]} aprobadas, {P["fallidas"]} fallidas**']], [7, 1.2, 2]))
add(table('Resultados de las herramientas de accesibilidad.', ['Herramienta', 'Alcance', 'Resultado'], [
    [f'axe-core {A["version"]}', f'{A["estados"]} estados de las 5 vistas (claro, oscuro y móvil)', f'{A["violaciones"]} violaciones; {A["aprobadas"]} comprobaciones superadas'],
    ['Lighthouse 13.7', '5 vistas', 'Accesibilidad: ' + ', '.join(str(x) for x in lh_a11y) + '/100 en todas'],
    ['html-validate', '5 archivos HTML', '0 errores'],
    ['Cálculo de contraste WCAG', 'Modo claro y oscuro', f'{n_ok}/{len(contraste)} combinaciones cumplen'],
], [2.2, 3.6, 4]))

# 6. Despliegue
add(h1('6. Despliegue, código fuente y conclusiones'))
add(h2('Despliegue mediante Ngrok'))
add(p('El prototipo se sirve con un servidor Node.js que publica únicamente la carpeta public/ en el puerto 8080 (bloquea archivos ocultos y rutas externas) y se expone a Internet con un túnel HTTPS de Ngrok. Se comprobó que las cinco vistas cargan por el enlace público y que archivos internos como package.json o .git no son accesibles (respuesta 404).', after=40))
if (EV / '39-despliegue-ngrok.png').exists():
    add(figure('39-despliegue-ngrok.png', 5.4, 'Prototipo cargado a través del enlace público de Ngrok (captura real).'))
else:
    add(p('[CAPTURA DE NGROK PENDIENTE]', b=True, color='C00000', jc='center'))
add(table('Enlaces de la entrega y credenciales de demostración.', ['Recurso', 'Enlace o dato'], [
    ['Prototipo publicado (Ngrok)', f'[{NGROK}]({NGROK})'],
    ['Código fuente (GitHub)', f'[{REPO}]({REPO})'],
    ['Usuario de demostración', 'tecnico@friocontrol.demo'],
    ['Contraseña de demostración', 'Demo2026!'],
    ['Ejecución local', 'Descargar o clonar el repositorio y ejecutar npm install y npm start (instrucciones completas en README.md).'],
], [2.6, 7.4], sz=18))
add(p('Las credenciales son ficticias: la autenticación es simulada y los datos se guardan solo en el navegador. El enlace de Ngrok está disponible mientras el equipo que ejecuta el servidor permanece encendido; en el primer acceso, Ngrok puede mostrar una página de aviso con el botón «Visit Site».', sz=18, i=True, jc='left', after=60))
add(h2('Conclusiones'))
for t in ['Aplicar WCAG 2.2 desde el diseño fue más sencillo que corregir después: usar elementos HTML nativos resolvió por sí mismo gran parte de la navegación por teclado y de la compatibilidad con lectores de pantalla.',
          'Los criterios nuevos de WCAG 2.2 (foco no oculto, tamaño del objetivo, entrada redundante y autenticación accesible) mejoran la experiencia de todos los usuarios, no solo la de personas con discapacidad.',
          f'Las pruebas automatizadas ({P["aprobadas"]} de {P["total"]} aprobadas y {A["violaciones"]} violaciones en axe-core) permitieron demostrar con evidencias el funcionamiento y la accesibilidad, aunque no sustituyen la revisión con lectores de pantalla y usuarios reales.',
          'Los mensajes de error claros, la confirmación antes de eliminar y la persistencia de datos hacen que el prototipo sea comprensible y tolerante a errores.']:
    add(bullet(t))
add(h2('Referencias'))
REFS = [
    'Deque Systems. (s. f.). *axe-core: Accessibility engine for automated Web UI testing*. [https://github.com/dequelabs/axe-core](https://github.com/dequelabs/axe-core)',
    'Microsoft. (s. f.). *Accessibility testing*. Playwright. [https://playwright.dev/docs/accessibility-testing](https://playwright.dev/docs/accessibility-testing)',
    'Mozilla. (s. f.). *HTML: A good basis for accessibility*. MDN Web Docs. [https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML)',
    'ngrok. (s. f.). *ngrok documentation*. [https://ngrok.com/docs/](https://ngrok.com/docs/)',
    'W3C. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation. [https://www.w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/)',
    'W3C Web Accessibility Initiative. (2023). *Understanding WCAG 2.2*. [https://www.w3.org/WAI/WCAG22/Understanding/](https://www.w3.org/WAI/WCAG22/Understanding/)',
    'W3C Web Accessibility Initiative. (s. f.). *ARIA Authoring Practices Guide (APG)*. [https://www.w3.org/WAI/ARIA/apg/](https://www.w3.org/WAI/ARIA/apg/)',
]
for r in REFS:
    # cursiva simple para el título (*texto*)
    parts = re.split(r'(\*[^*]+\*)', r)
    inner = ''.join(f'<w:r>{rpr(False, True, 18)}<w:t xml:space="preserve">{escape(x[1:-1])}</w:t></w:r>' if x.startswith('*') and not x.startswith('**') else runs(x, 18) for x in parts if x)
    add(p(inner=inner, jc='left', after=60, ind='<w:ind w:left="400" w:hanging="400"/>', line=240))

# ----------------------------------------------------------------------------- ensamblado
sect1 = tpl_sect  # carátula: márgenes originales, sin encabezado ni pie reales
last = cover[-1]
cover[-1] = last.replace('</w:rPr></w:pPr>', '</w:rPr>' + sect1 + '</w:pPr>', 1)
assert sect1 in cover[-1]

pg = re.search(r'<w:pgMar [^>]*/>', tpl_sect).group(0)
left = re.search(r'w:left="([\d.]+)"', pg).group(1)
right = re.search(r'w:right="([\d.]+)"', pg).group(1)
sect2 = ('<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr1"/><w:footerReference w:type="default" r:id="rIdFtr1"/>'
         '<w:type w:val="nextPage"/><w:pgSz w:h="15840" w:w="12240" w:orient="portrait"/>'
         f'<w:pgMar w:top="1640" w:bottom="1500" w:left="{left}" w:right="{right}" w:header="420" w:footer="300" w:gutter="0"/></w:sectPr>')

new_doc = head + ''.join(cover) + ''.join(B) + sect2 + '</w:body></w:document>'

NS = re.search(r'<w:document ([^>]*)>', doc).group(1)
# Encabezado: logotipo y lema de la plantilla. Pie: logotipo «UTM Unidos» y número de página.
hdr_logo = header_logo.replace('w:before="296.600341796875"', 'w:before="0"')
header = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {NS}>{hdr_logo}{header_slogan}</w:hdr>'
num_par = re.sub(r'<w:r [^>]*>(?:(?!</w:r>).)*<w:t xml:space="preserve">2 </w:t></w:r>',
                 '<w:r><w:rPr>' + FONT + '<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>'
                 '<w:r><w:rPr>' + FONT + '<w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>'
                 '<w:r><w:rPr>' + FONT + '<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>'
                 '<w:r><w:rPr>' + FONT + '<w:sz w:val="20"/></w:rPr><w:t>2</w:t></w:r>'
                 '<w:r><w:rPr>' + FONT + '<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>', footer_num, flags=re.S)
num_par = re.sub(r'<w:jc w:val="left"/>', '<w:jc w:val="right"/>', num_par, count=1)
num_par = re.sub(r'<w:ind [^>]*/>', '<w:ind w:left="0" w:right="0"/>', num_par, count=1)
assert 'PAGE' in num_par
unidos = re.sub(r'w:before="[\d.]+"', 'w:before="0"', footer_unidos, count=1)
unidos = re.sub(r'<w:ind [^>]*/>', '<w:ind w:left="0" w:right="0"/>', unidos, count=1).replace('<w:jc w:val="left"/>', '<w:jc w:val="center"/>', 1)
footer = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {NS}>{unidos}{num_par}</w:ftr>'

rels = zin.read('word/_rels/document.xml.rels').decode('utf8')
rels = rels.replace('</Relationships>', ''.join(rels_extra)
                    + '<Relationship Id="rIdHdr1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>'
                    + '<Relationship Id="rIdFtr1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>'
                    + '</Relationships>')
tpl_rels = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="(media/[^"]+)"', rels))
REL_IMG = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'
hdr_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + ''.join(f'<Relationship Id="{r}" Type="{REL_IMG}" Target="{tpl_rels[r]}"/>' for r in ('rId6', 'rId7')) + '</Relationships>')
ftr_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            f'<Relationship Id="rId11" Type="{REL_IMG}" Target="{tpl_rels["rId11"]}"/></Relationships>')
ct = zin.read('[Content_Types].xml').decode('utf8').replace('</Types>',
    '<Override ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml" PartName="/word/header1.xml"/>'
    '<Override ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml" PartName="/word/footer1.xml"/>'
    '<Override ContentType="application/vnd.openxmlformats-package.core-properties+xml" PartName="/docProps/core.xml"/></Types>')
core = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
        '<dc:title>Actividad N.º 7 — FríoControl Pro (WCAG 2.2)</dc:title><dc:creator>Angie Julieth Travez Muñoz</dc:creator>'
        '<dc:language>es-EC</dc:language></cp:coreProperties>')
root_rels = zin.read('_rels/.rels').decode('utf8')
if 'core.xml' not in root_rels:
    root_rels = root_rels.replace('</Relationships>', '<Relationship Id="rIdCore" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')

OUT.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    for item in zin.infolist():
        if item.filename in ('word/document.xml', 'word/_rels/document.xml.rels', '[Content_Types].xml', '_rels/.rels'):
            continue
        z.writestr(item, zin.read(item.filename))
    z.writestr('[Content_Types].xml', ct)
    z.writestr('_rels/.rels', root_rels)
    z.writestr('docProps/core.xml', core)
    z.writestr('word/document.xml', new_doc)
    z.writestr('word/_rels/document.xml.rels', rels)
    z.writestr('word/header1.xml', header)
    z.writestr('word/footer1.xml', footer)
    z.writestr('word/_rels/header1.xml.rels', hdr_rels)
    z.writestr('word/_rels/footer1.xml.rels', ftr_rels)
    for file in media_extra:
        z.write(EV / file, f'word/media/ev_{file}')
print('DOCX:', OUT.relative_to(ROOT))

subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', str(OUT.parent), str(OUT)],
               check=True, capture_output=True)
print('PDF: ', OUT.with_suffix('.pdf').relative_to(ROOT))
