import {readFileSync as read,writeFileSync as write} from 'node:fs'
const html=read('dist/index.html','utf8').replace(/\r\n/g,'\n')
const script=html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/)[0]
const js=read('dist/'+script.split('src="')[1].split('"')[0],'utf8')
write('Spielen.html',html.replace(script,'').replace(/<script id="local-launch">[\s\S]*?<\/script>/,'').replace('</body>',()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>'))
