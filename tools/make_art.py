"""인물 그림 → 게임용 그림 데이터(src/art/<id>.json).
사용법:
  python3 tools/make_art.py <id> <인물시트.png> <CCTV.png>
  python3 tools/make_art.py --stare <id> <카메라응시.png>   (이상 징후 컷 A)
  python3 tools/make_art.py --empty <CCTV1.png> <CCTV2.png> ...   (빈 방 합성, 2장 이상)
  python3 tools/make_art.py --office <관리관실.png>   (시작 화면 CAM 06, 연출 E)
규격(설계서 '아트 구조' 참고):
  증명사진 128px, 표정 96x112px 6종, CCTV 160px → 흑백, 대비 보정, 청록 7색, 디더링
  사연 장면용 컬러 얼굴(기본·미소·불안·슬픔) 96x112px, 24색, 디더링 없음
  인물 시트는 1254px 기준 레이아웃(왼쪽 큰 초상, 오른쪽 위 표정 3x2)이어야 한다.
"""
import sys,io,json,base64,os
from PIL import Image,ImageOps
import numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAL=[(7,11,13),(14,23,26),(21,35,42),(39,64,74),(79,118,130),(159,196,207),(217,238,242)]
P=Image.new('P',(1,1));P.putpalette(sum(PAL,())+(0,0,0)*(256-len(PAL)))
def teal(img,size):
    g=ImageOps.autocontrast(ImageOps.grayscale(img.resize(size,Image.LANCZOS)),cutoff=1).convert('RGB')
    return g.quantize(palette=P,dither=Image.Dither.FLOYDSTEINBERG)
def b64(im):
    b=io.BytesIO();im.save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def sheet(path):
    im=Image.open(path).convert('RGB')
    if im.size!=(1254,1254):im=im.resize((1254,1254),Image.LANCZOS)
    d={'photo':b64(teal(im.crop((14,14,560,560)),(128,128)))}
    crops=[im.crop((x+6,y+4,x+198,y+228)) for y in (231,534) for x in (586,811,1036)]
    d['face']=[b64(teal(c,(96,112))) for c in crops]
    d['color']={i:b64(crops[i].resize((96,112),Image.LANCZOS).quantize(colors=24,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)) for i in (0,2,3,5)}
    return d
def main(a):
    if a[0]=='--stare':
        cid,img=a[1],a[2];f=os.path.join(ROOT,f'src/art/{cid}.json');d=json.load(open(f,encoding='utf-8'))
        d['stare']=b64(teal(Image.open(img).convert('RGB'),(160,160)))
        open(f,'w',encoding='utf-8').write(json.dumps(d,ensure_ascii=False));print('이상 징후 컷(카메라 응시) 저장:',cid);return
    if a[0]=='--office':
        open(os.path.join(ROOT,'src/art/_office.json'),'w').write(json.dumps(b64(teal(Image.open(a[1]).convert('RGB'),(160,160)))))
        print('관리관실 CCTV 저장 (시작 화면 CAM 06)');return
    if a[0]=='--empty':
        A=np.median(np.stack([np.asarray(Image.open(p).convert('L').resize((320,320),Image.LANCZOS),dtype=np.float32) for p in a[1:]]),axis=0)
        open(os.path.join(ROOT,'src/art/_empty.json'),'w').write(json.dumps(b64(teal(Image.fromarray(A.astype(np.uint8)).convert('RGB'),(160,160)))))
        print('빈 방 저장. 사람이 겹치는 자리가 있으면 자국이 남으니 결과를 꼭 눈으로 확인할 것.');return
    cid,sh,cc=a
    d=sheet(sh);d['cam']=b64(teal(Image.open(cc).convert('RGB'),(160,160)))
    open(os.path.join(ROOT,f'src/art/{cid}.json'),'w',encoding='utf-8').write(json.dumps(d,ensure_ascii=False))
    print('저장:',cid,'→ src/manifest.json 의 cast_order/art_order, ui.js 의 PID·FIG 에도 추가할 것')
if __name__=='__main__':main(sys.argv[1:])
