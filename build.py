"""격리동 근무일지 빌드: src/ 의 조각을 합쳐 HTML 한 파일로 만든다.
사용법: python3 build.py 0.08   → '격리동 근무일지 v.0.08.html'
"""
import sys,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
R=lambda n:open('src/'+n,encoding='utf-8').read()
ver=sys.argv[1] if len(sys.argv)>1 else 'dev'
man=json.load(open('src/manifest.json',encoding='utf-8'))
cast=',\n\n'.join(R('cast/'+i+'.js') for i in man['cast_order'])
main="\n'use strict';\n"+R('data.js')+'const CAST=[\n'+cast+'\n];\n'+R('data_truth.js')+R('logic.js')+''.join(R(f) for f in ['sound.js','cut.js','title.js','tutorial.js'] if os.path.exists('src/'+f))+R('ui.js')+R('export.js')
head=R('head.html')
import re
head=re.sub(r'<title>격리동 근무일지 v\.[^<]*</title>','<title>격리동 근무일지 v.'+ver+'</title>',head)
art='{'+', '.join(json.dumps(k,ensure_ascii=False)+': '+R('art/'+k+'.json') for k in man.get('art_order',man['cast_order'])+['_empty']+(['_office'] if os.path.exists('src/art/_office.json') else []))+'}'
import base64,glob
sfx={os.path.basename(f)[:-4]:'data:audio/mpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('src/sfx/*.mp3'))}
bgm={os.path.basename(f)[:-4]:'data:audio/mpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('src/bgm/*.mp3'))}
bgmjs=('<script>window.BGM='+json.dumps(bgm)+';</script>\n') if bgm else ''
sfxjs=('<script>window.SFX='+json.dumps(sfx)+';</script>\n') if sfx else ''
out=head+'<style>\n'+R('style.css')+'</style>\n'+R('body.html')+'<script>window.ART='+art+';</script>\n'+sfxjs+bgmjs+'<script>\n'+main+'</script>\n'+R('tail.html')
name=sys.argv[2] if len(sys.argv)>2 else '격리동 근무일지 v.'+ver+'.html'
open(name,'w',encoding='utf-8').write(out); print(name,len(out))
