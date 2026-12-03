css=open('src/style.css').read()
js=open('src/engine.js').read().replace("if (typeof module !== 'undefined') module.exports = { makeEngine };","")
ui=open('src/ui1.js').read()+open('src/ui2.js').read()+open('src/ui3.js').read()
html=f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nhóm 8 WMS</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap&subset=vietnamese" rel="stylesheet">
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<style>
{css}
</style>
</head>
<body>
<div id="app"><p style="padding:24px;font-family:system-ui">Đang tải Nhóm 8 WMS…</p></div>
<script>
{js}
</script>
<script>
{ui}
</script>
</body>
</html>'''
open('index.html','w').write(html)
print(len(html))
