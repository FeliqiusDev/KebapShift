import {readFileSync as read,writeFileSync as write} from 'node:fs'
const directory=process.argv[2]??'dist-developer'
const html=read(directory+'/index.html','utf8').replace(/\r\n/g,'\n')
const script=html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/)[0]
const js=read(directory+'/'+script.split('src="')[1].split('"')[0],'utf8')
const standalone=html.replace(/(<link rel="icon"[^>]* href=")\/([^"]+\.png)"/,(_,start,path)=>
 start+'data:image/png;base64,'+read(directory+'/'+path).toString('base64')+'"')
write('Spielen.html',standalone.replace(script,'').replace(/<script id="local-launch">[\s\S]*?<\/script>/,'').replace('</body>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>'))
