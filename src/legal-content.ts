
import type {Language} from './i18n'
import {privacyDE} from './legal-privacy-de'
import {privacyEN} from './legal-privacy-en'
import {threeLicense} from './legal-licenses'

export type LegalKind='privacy'|'imprint'

// Confirm the operator's legal identity and privacy roles before publishing.
type Provider={
 website:string
 product:string
 businessName:string
 proprietor:string
 street:string
 postalCode:string
 city:string
 country:string
 countryEN:string
 email:string
 supportEmail:string
 phone:string
 internationalPhone:string
 technicalDevelopment:string
 taxNumber:string
 vatId?:string
 economicId?:string
 consumerDispute?:Record<Language,string>
}
export const provider:Provider={
 website:'https://kebap-shift.de',
 product:'Kebap Shift',
 businessName:'rezan works',
 proprietor:'Rezan Yalcin',
 street:'Acherstraße 22',
 postalCode:'53111',
 city:'Bonn',
 country:'Deutschland',
 countryEN:'Germany',
 email:'Work@rezan.me',
 supportEmail:'kebapshift@gmx.de',
 phone:'0172 7791861',
 internationalPhone:'+49 172 7791861',
 technicalDevelopment:'Lukas Commer, Felix Mertens',
 taxNumber:'222/5510/5676'
}

export type LegalBlock=
 | {kind:'heading',text:string,level:3|4,callout?:boolean}
 | {kind:'text'|'license',text:string}
 | {kind:'lines'|'list',lines:string[]}
 | {kind:'privacyLink'}

const heading=(text:string,level:3|4=3,callout=false):LegalBlock=>({kind:'heading',text,level,callout})
const paragraph=(text:string):LegalBlock=>({kind:'text',text})
const lines=(...values:string[]):LegalBlock=>({kind:'lines',lines:values})

function address(en:boolean){
 return lines(provider.businessName,provider.proprietor,provider.street,
  provider.postalCode+' '+provider.city,en?provider.countryEN:provider.country)
}
function contact(en:boolean){
 return lines((en?'Email: ':'E-Mail: ')+provider.email,
  en?'Telephone: {{internationalPhone}}':'Telefon: {{phone}}','Website: '+provider.website)
}

function privacy(en:boolean):LegalBlock[]{
 const blocks:LegalBlock[]=[lines(provider.product,en?'Last updated: 24 December 2026':'Stand: 24. Dezember 2026')]
 for(const section of (en?privacyEN:privacyDE).trim().split(/\n\s*\n/)){
  const rows=section.split('\n').map(line=>line.trim())
  const first=rows[0]
  if(/^\d+\.\d* /.test(first)){
   blocks.push(heading(first,/^\d+\.\d+ /.test(first)?4:3,first.startsWith('16. ')))
  }else if(first==='@anbieter'){
   blocks.push(address(en))
  }else if(first==='@kontakt'){
   blocks.push(contact(en))
  }else if(first==='@entwicklung'){
   blocks.push(lines(en?'Technical Development and Maintenance:':'Technische Entwicklung und Betreuung:',provider.technicalDevelopment))
  }else if(first.startsWith('- ')){
   const items:string[]=[]
   for(const row of rows){
    if(row.startsWith('- '))items.push(row.slice(2))
    else items[items.length-1]+=' '+row
   }
   blocks.push({kind:'list',lines:items})
  }else if(first==='Cloudflare, Inc.'||/^(https:\/\/|E-Mail:|Email:|Website:|Speichermechanismus:|Storage mechanism:)/.test(first)){
   blocks.push(lines(...rows))
  }else{
   blocks.push(paragraph(rows.join(' ').replaceAll('{{email}}',provider.email)))
  }
 }
 return blocks
}

function imprint(language:Language):LegalBlock[]{
 const en=language==='en'
 const blocks:LegalBlock[]=[
  lines(provider.product,en?'Information pursuant to Section 5 of the German Digital Services Act (DDG)':'Angaben gemäß § 5 DDG'),
  heading(en?'Service Provider':'Diensteanbieter'),address(en),
  heading(en?'Contact':'Kontakt'),contact(en),
  lines((en?'Support and feedback: ':'Support und Feedback: ')+provider.supportEmail),
  heading(en?'Tax number':'Steuernummer'),paragraph(provider.taxNumber)
 ]
 if(provider.vatId)blocks.push(heading(en?'VAT Identification Number':'Umsatzsteuer-Identifikationsnummer'),paragraph(provider.vatId))
 if(provider.economicId)blocks.push(heading(en?'Business Identification Number':'Wirtschafts-Identifikationsnummer'),paragraph(provider.economicId))
 const dispute=provider.consumerDispute?.[language]
 if(dispute)blocks.push(heading(en?'Consumer Dispute Resolution':'Verbraucherstreitschlichtung'),paragraph(dispute))

 blocks.push(
  heading(en?'Technical Development and Maintenance':'Technische Entwicklung und Betreuung'),paragraph(provider.technicalDevelopment),
  heading(en?'About Kebap Shift':'Über Kebap Shift'),
  paragraph(en?'Kebap Shift is an independent browser-based 3D simulation game in which players run and manage a virtual kebab shop.':
   'Kebap Shift ist ein browserbasiertes Indie-3D-Simulationsspiel, in dem Spieler einen virtuellen Dönerladen betreiben und verwalten.'),
  heading(en?'Development':'Entwicklung'),
  paragraph(en?'Kebap Shift was developed with the help of generative artificial intelligence, including ChatGPT by OpenAI.':
   'Kebap Shift wurde unter Einsatz generativer künstlicher Intelligenz, insbesondere ChatGPT von OpenAI, entwickelt.'),
  paragraph(en?'The businesses, processes, characters and economic relationships depicted in the game are intended for entertainment and simulation.':
   'Die im Spiel dargestellten Geschäfte, Abläufe, Figuren und wirtschaftlichen Zusammenhänge dienen der Unterhaltung und der spielerischen Simulation.'),
  heading(en?'Copyright and Usage Rights':'Urheberrecht und Nutzungsrechte'),
  paragraph(en?'Where content, programs, graphics, designs, models or other elements on this website are protected by copyright or other rights, the applicable legal provisions apply.':
   'Soweit die auf dieser Website bereitgestellten Inhalte, Programme, Grafiken, Gestaltungen, Modelle und sonstigen Bestandteile urheberrechtlich oder durch andere Schutzrechte geschützt sind, gelten die jeweiligen gesetzlichen Bestimmungen.'),
  paragraph(en?'Third-party rights and the license terms of the software libraries used remain in effect.':
   'Rechte Dritter und die Lizenzbedingungen eingesetzter Softwarebibliotheken bleiben unberührt.'),
  paragraph(en?'Use of protected material beyond what the law permits requires permission from the relevant rights holder.':
   'Die Verwendung geschützter Inhalte über die gesetzlich zulässigen Grenzen hinaus bedarf der Zustimmung des jeweiligen Rechteinhabers.'),
  heading(en?'Fictional Courier':'Fiktiver Lieferdienst'),
  paragraph(en?'LieferAli is a fictional character inspired by urban delivery couriers, including couriers seen in the public appearance of Lieferando. The character, clothing and lettering were designed for Kebap Shift independently of Lieferando. Rights to the Lieferando marks belong to their respective owners.':
   'LieferAli ist eine fiktive Spielfigur, inspiriert von städtischen Fahrradkurieren, wie sie unter anderem im öffentlichen Auftritt von Lieferando zu sehen sind. Figur, Kleidung und Aufdrucke wurden für Kebap Shift unabhängig von Lieferando gestaltet. Die Rechte an den Kennzeichen von Lieferando liegen bei den jeweiligen Rechteinhabern.'),
  heading(en?'Software and Licenses':'Verwendete Software und Lizenzen'),
  paragraph(en?'The game uses the open-source Three.js library among its tools for rendering 3D graphics.':
   'Für die dreidimensionale Darstellung wird unter anderem die Open-Source-Bibliothek Three.js verwendet.'),
  lines('Three.js','https://threejs.org/',en?'License: MIT License':'Lizenz: MIT License'),
  {kind:'license',text:threeLicense},
  heading(en?'External Links':'Externe Links'),
  paragraph(en?'Our website may link to external websites. Their respective operators are responsible for their content.':
   'Unsere Website kann Verweise auf externe Websites enthalten. Für deren Inhalte sind die jeweiligen Anbieter verantwortlich.'),
  paragraph(en?'We will review relevant links and remove them when necessary if we receive specific reports of unlawful content.':
   'Bei konkreten Hinweisen auf rechtswidrige Inhalte werden wir betroffene Verlinkungen prüfen und erforderlichenfalls entfernen.'),
  heading(en?'Privacy':'Datenschutz'),
  paragraph(en?'Our Privacy Policy explains how personal data is processed.':
   'Informationen zur Verarbeitung personenbezogener Daten findest du in unserer Datenschutzerklärung.'),
  {kind:'privacyLink'}
 )
 return blocks
}

export function legalDocument(view:LegalKind,language:Language):LegalBlock[]{
 return view==='privacy'?privacy(language==='en'):imprint(language)
}
