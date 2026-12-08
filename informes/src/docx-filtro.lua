-- Saltos de página, portada centrada y limpieza para Word
function Div(el)
  if el.classes:includes('page-break') then
    return pandoc.RawBlock('openxml', '<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
  end
  if el.classes:includes('cover') then
    el.attributes['custom-style'] = 'Portada'
    return el
  end
end
