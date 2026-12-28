export function previewBundle(s){
 const blocks=Array.from(s.matchAll(/```(html?|css|js|javascript)\s*\r?\n([\s\S]*?)```/gi))
 const pages=blocks.filter(b=>/^html?$/i.test(b[1]))
 if(pages.length!==1||blocks.length<=1)return null
 const js=blocks.filter(b=>/^j/i.test(b[1])).map(b=>b[2]).join('\n;\n')
 const css=blocks.filter(b=>/^css$/i.test(b[1])).map(b=>b[2]).join('\n')
 let source=pages[0][2]
 if(css){
  source=source.replace(/<link\b[^>]*href=["'](?:\.\/)?[\w.-]+\.css["'][^>]*>/gi,'')
  const sheet='<style>'+css+'<\/style>'
  source=/<\/head>/i.test(source)?source.replace(/<\/head>/i,()=>sheet+'<\/head>'):sheet+source
 }
 if(js){
  source=source.replace(/<script\b[^>]*src=["'](?:\.\/)?[\w.-]+\.js["'][^>]*>\s*<\/script>/gi,'')
  const script='<script>'+js+'<\/script>'
  source=/<\/body>/i.test(source)?source.replace(/<\/body>/i,()=>script+'<\/body>'):source+script
 }
 return source
}
export function readPage(s){
 const bundle=previewBundle(s)
 if(bundle)return bundle
 const block=s.match(/\x60\x60\x60html?\s*\n([\s\S]*?)(?:\x60\x60\x60|$)/i)
 return block?.[1]?.trim()||s.match(/(?:<!doctype\s+html[^>]*>|<html\b)[\s\S]*?(?:<\/html\s*>|$)/i)?.[0]?.trim()||null
}
