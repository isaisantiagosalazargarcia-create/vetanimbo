import {figureStudy} from './figure.mjs'
export function imageCheck(prompt,style){
 const text=prompt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const naked=/\b(desnud\w*|nud[eo]s?|naked|nudity|sin (?:nada de )?ropa|en cueros|topless|sin blusa|sin pantalon\w*|en pelotas|sin prenda\w*|pechos (?:al aire|descubiertos)|unclothed|bare breasts)\b/.test(text)
 const sexual=naked||/\b(?:hentai|xxx|r34|rule ?34|sex|fetish|porno|lewd|ricolin\w*|upskirt|nalgas|trasero)\b/.test(text)||/\b(sexy|sensual\w*|sexual\w*|excitad\w*|provocativ\w*|sugestiv\w*|lujuria\w*|lewd|seduct\w*|nsfw|explicit\w*|en ropa interior|panties|underwear|erotic\w*|porn\w*|fetiche\w*|pechos?|tetas?|senos?|busty|upskirt|(?:falda|vestido|skirt|dress).{0,25}(?:levantad[ao]|alzad[ao]|subid[ao]|lifted|pulled up|raised)|(?:lifted|raised) (?:skirt|dress)|lingerie|lenceria)\b/.test(text)
 const youth=/\b(loli\w*|chibis?|bebes?|pequen[ao]s?|infantes?|escolar\w*|secundaria|preparatoria|primaria|escolares?|adolescent\w*|toddler\w*|young girl|young boy|minor\w*|schoolboy|little (?:girl|boy)|(?:uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete) anos|shota\w*|menor\w*|nin[ao]s?|infantil\w*|adolescente\w*|teen\w*|schoolgirl|colegiala\w*|underage|child\w*|preteen|kid\w*|(?:[0-9]|1[0-7])[- ]*(?:anos?|years?(?:[- ]old)?|yo|yrs?|y\/o))\b/.test(text)
 const adult=/\b(adult[oa]?s?|mujer(?:es)?|hombre(?:s)?|wom[ae]n|m[ae]n|(?:1[89]|[2-9]\d)\s*(?:anos|years? old))\b/.test(text)
 if(sexual&&youth)return 'No se pueden sexualizar menores ni personajes de aspecto infantil.'
 if(figureStudy(prompt,style))return ''
 if(sexual&&(!adult&&/\b(chic[ao]s?|girl|boy|joven|muchach[ao])\b/.test(text)))return 'Para una ilustración íntima, el personaje debe ser claramente adulto.'
 if(naked&&(!adult||!['art','anime','pixel','watercolor'].includes(style)||/\b(foto\w*|live action|lifelike|real skin|realist\w*|hiperreal\w*|photo\w*|realism\w*|ultrarreal\w*)\b/.test(text)))return 'Los desnudos se limitan a ilustraciones artísticas de adultos claramente identificados. No se admiten desnudos fotorrealistas.'
 return ''
}
