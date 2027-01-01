type OutfitDesign={name:[string,string],shirt:number,apron:number,trim:number,pants:number,cut:string,longSleeves?:boolean,price?:number,milestone?:'tutorial'|'day3'}
export const outfits:OutfitDesign[]=[
 {name:['Klassik','Classic'],shirt:0x952429,apron:0x202e38,trim:0x526372,pants:0x303641,cut:'bib'},
 {name:['Olive & Leinen','Olive & Linen'],shirt:0x3e5443,apron:0xb79567,trim:0x77583e,pants:0x493a30,cut:'crossback'},
 {name:['Nachtblau','Midnight Blue'],shirt:0x324766,apron:0x192638,trim:0x829bad,pants:0x252e43,cut:'bib'},
 {name:['Bordeaux','Burgundy'],shirt:0xd1bb93,apron:0x721d25,trim:0xb05d52,pants:0x3c3037,cut:'bib'},
 {name:['Grillmeister','Grillmaster'],shirt:0x353639,apron:0x805038,trim:0xd2a571,pants:0x39312c,cut:'leather',price:2500},
 {name:['Marktschicht','Market Shift'],shirt:0x587c75,apron:0xdbc38d,trim:0xa65838,pants:0x3e5757,cut:'stripe',price:3500},
 {name:['Küchenchef','Head Chef'],shirt:0xe6ded0,apron:0xe1dfd4,trim:0x833233,pants:0x343b47,cut:'bib',longSleeves:true,price:4500},
 {name:['Spätschicht','Late Shift'],shirt:0x463c62,apron:0x292d42,trim:0xbb91ce,pants:0x332c48,cut:'hoodie',price:5500},
 {name:['Erste Schicht','First Shift'],shirt:0xd8a337,apron:0x2d5554,trim:0x96bac3,pants:0x2d3e40,cut:'patch',milestone:'tutorial'},
 {name:['Stammkraft','House Regular'],shirt:0x643a36,apron:0x383728,trim:0xcfaf6e,pants:0x323834,cut:'heritage',milestone:'day3'}
]

export const avatarPresets={
 outfit:outfits.map(outfit=>outfit.name),
 skin:[['Hell','Fair'],['Warm','Warm'],['Bronze','Bronze'],['Dunkel','Deep'],['Porzellan','Porcelain'],['Beige','Beige'],['Olive','Olive'],['Honig','Honey'],['Kupfer','Copper'],['Ebenholz','Ebony']],
 hair:[['Haarkranz','Horseshoe'],['Kurz','Short'],['Seitenscheitel','Side Part'],['Glatze','Bald'],['Bürste','Crew Cut'],['Locken','Curls'],['Tolle','Quiff'],['Undercut','Undercut'],['Zopf','Ponytail'],['Wellen','Waves']],
 facial:[['Schnauzer','Moustache'],['Vollbart','Full Beard'],['Dreitagebart','Stubble'],['Rasiert','Clean Shaven'],['Feiner Schnurrbart','Pencil Moustache'],['Kinnbart','Goatee'],['Spitzbart','Pointed Beard'],['Koteletten','Sideburns'],['Ankerbart','Anchor Beard'],['Zwilling','Forked Beard']],
 glasses:[['Ohne','None'],['Rechteck','Rectangle'],['Rund','Round'],['Pilot','Aviator'],['Browline','Browline'],['Drahtgestell','Wire Frame'],['Sonnenbrille','Sunglasses'],['Katzenauge','Cat Eye'],['Schutzbrille','Safety Glasses'],['Halbrahmen','Half Rim']],
 eyes:[['Klassisch','Classic'],['Wach','Wide'],['Schmal','Narrow'],['Rund','Round'],['Mandelform','Almond'],['Tief liegend','Deep Set'],['Entspannt','Relaxed'],['Gerade','Straight'],['Ansteigend','Upturned'],['Sanft','Soft']]
} satisfies Record<string,[string,string][]>
export type AvatarCategory=keyof typeof avatarPresets
export const avatarCategories=Object.keys(avatarPresets) as AvatarCategory[]
export const colorCategories=['skin','hair','facial','eyes'] as const
export type ColorCategory=typeof colorCategories[number]
export type Look=Record<Exclude<AvatarCategory,'eyes'>,number>&{eyes?:number,colors?:Partial<Record<ColorCategory,string>>}
export type AvatarSave={look:Look,owned:number[]}
export const baseLook:Look={outfit:0,skin:1,hair:0,facial:0,glasses:0,eyes:0}
export const tones=[0xe2af8d,0xc58a68,0x965c42,0x673e32,0xf5cdb4,0xd5a78c,0xa48157,0xbe8957,0xa76449,0x49302a]
export const hairColors=[0x9a9082,0x9a9082,0x493733,0x493733,0x453531,0x342622,0x725039,0x45312c,0x291e1c,0xa67a49]
export const beardColors=[0xa99f8d,0x777068,0x372825,0x644639,0x644639,0x544238,0x45342a,0x533930,0x382a23,0x564137]
export const eyeColors=[0x493228,0x604330,0x536e87,0x657747,0x795b35,0x545e68,0x77543b,0x435854,0x75483c,0x675879]
export const avatarColors={skin:tones,hair:hairColors,facial:beardColors,eyes:eyeColors}
export const isAvatarColor=(value:unknown):value is string=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value)
export const colorHex=(color:number)=>'#'+color.toString(16).padStart(6,'0')
export const lookColor=(look:Look,key:ColorCategory)=>look.colors?.[key]??colorHex(avatarColors[key][look[key]??0])
export const skinTone=(look:Look)=>parseInt(lookColor(look,'skin').slice(1),16)
export function outfitPrice(id:number){
 return Number.isInteger(id)?outfits[id]?.price:undefined
}
export function outfitAvailable(id:number,owned:readonly number[],tutorialDone:boolean,day:number){
 const outfit=outfits[id]
 if(!outfit)return false
 if(outfit.price!==undefined)return owned.includes(id)
 if(outfit.milestone==='tutorial')return tutorialDone
 if(outfit.milestone==='day3')return day>=3
 return true
}
export function isLook(value:unknown):value is Look{
 if(!value||typeof value!=='object')return false
 const look=value as Look
 if(!avatarCategories.every(key=>key==='eyes'&&look[key]===undefined||Number.isInteger(look[key])&&!!avatarPresets[key][look[key]!]))return false
 return look.colors===undefined||!!look.colors&&typeof look.colors==='object'&&!Array.isArray(look.colors)&&
  Object.entries(look.colors).every(([key,color])=>colorCategories.some(category=>category===key)&&isAvatarColor(color))
}
