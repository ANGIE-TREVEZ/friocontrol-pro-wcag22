"""Crea informes/src/referencia.docx a partir de la plantilla de pandoc:
- Página A4 con márgenes de 2,5 cm.
- Pie de página con número de página centrado («Página N»).
- Estilos «Portada» (centrado) y tipografía base legible.
Uso: python3 scripts/docx_reference.py <salida.docx>
"""
import re
import subprocess
import sys
import zipfile
from pathlib import Path

out = Path(sys.argv[1])
base = out.with_name('pandoc-base.docx')
with open(base, 'wb') as fh:
    fh.write(subprocess.run(['pandoc', '--print-default-data-file', 'reference.docx'], check=True, capture_output=True).stdout)

W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
FOOTER = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr {W}><w:p><w:pPr><w:jc w:val="center"/></w:pPr>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">FríoControl Pro · Actividad 7 · Página </w:t></w:r>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r>
<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>
</w:p></w:ftr>'''

SECT = ('<w:sectPr><w:footerReference w:type="default" r:id="rIdFooterPag"/>'
        '<w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="567" w:gutter="0"/></w:sectPr>')

STYLES_EXTRA = '''<w:style w:type="paragraph" w:customStyle="1" w:styleId="Portada"><w:name w:val="Portada"/><w:basedOn w:val="Normal"/><w:qFormat/>
<w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="120"/></w:pPr></w:style>'''

with zipfile.ZipFile(base) as zin, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == 'word/document.xml':
            xml = data.decode('utf8')
            xml = re.sub(r'<w:sectPr[\s\S]*?</w:sectPr>', SECT, xml) if '<w:sectPr' in xml else xml.replace('</w:body>', SECT + '</w:body>')
            if 'xmlns:r=' not in xml[:2000]:
                xml = xml.replace('<w:document ', '<w:document xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ', 1)
            data = xml.encode('utf8')
        elif item.filename == 'word/_rels/document.xml.rels':
            xml = data.decode('utf8').replace('</Relationships>',
                '<Relationship Id="rIdFooterPag" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer-pagina.xml"/></Relationships>')
            data = xml.encode('utf8')
        elif item.filename == '[Content_Types].xml':
            xml = data.decode('utf8').replace('</Types>',
                '<Override PartName="/word/footer-pagina.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>')
            data = xml.encode('utf8')
        elif item.filename == 'word/styles.xml':
            xml = data.decode('utf8').replace('</w:styles>', STYLES_EXTRA + '</w:styles>')
            data = xml.encode('utf8')
        zout.writestr(item, data)
    zout.writestr('word/footer-pagina.xml', FOOTER)
base.unlink()
print('referencia creada:', out)
