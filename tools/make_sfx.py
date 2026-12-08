import subprocess,numpy as np,glob,os
R='raw/'
def g(p):return glob.glob(R+p)[0]
SR=22050
def load(f,ss=0,t=None,sr=SR):
    a=['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-']
    return np.frombuffer(subprocess.run(a,capture_output=True).stdout,np.float32).copy()
def fade(x,fi=0.005,fo=0.05,sr=SR):
    n=len(x);a=int(fi*sr);b=int(fo*sr)
    if a:x[:a]*=np.linspace(0,1,a)
    if b:x[-b:]*=np.linspace(1,0,b)**2
    return x
def norm(x,peak=-3):
    m=np.abs(x).max();return x*(10**(peak/20)/m) if m>0 else x
def trim_lead(x,th=-45):
    e=np.abs(x);i=np.argmax(e>10**(th/20));return x[max(0,i-int(0.002*SR)):]
def save(name,x,br='48k'):
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,'out/'+name+'.mp3'],input=x.astype(np.float32).tobytes())
    print(name,round(len(x)/SR,2),'s',os.path.getsize('out/'+name+'.mp3'),'B')
cas=g('*Cassette*')
save('rec_stop',norm(fade(trim_lead(load(cas,11.5,0.7)),0.002,0.12)))
save('rec_play',norm(fade(trim_lead(load(cas,0.0,0.6)),0.002,0.12),-6))
al=g('*alarm_buzzer*')
save('alarm',norm(fade(load(al,0.05,2.9),0.005,0.15),-4))
save('notice',norm(fade(load(al,0.05,0.55),0.005,0.08),-8))
pa=g('*Road_map*')
save('paper1',norm(fade(load(pa,4.95,0.55),0.01,0.15),-6))
save('paper2',norm(fade(load(pa,10.9,0.6),0.01,0.15),-6))
dr=g('*metal_barrier*')
save('door',norm(fade(load(dr,0.08,2.6),0.004,0.6),-3),'56k')
tw=g('*Typewriter*')
save('type',norm(fade(trim_lead(load(tw,0,0.4)),0.001,0.08)))
# hum loop: period T, periodic extension with margins
ne=g('*Neon*')
x=load(ne,0.5,9.0);T=6.0;N=int(T*SR);F=int(1.0*SR)
body=x[:N].copy();tail=x[N:N+F]
w=np.linspace(0,1,F)
body[:F]=body[:F]*np.sqrt(w)+tail*np.sqrt(1-w)
M=int(0.25*SR)
loop=np.concatenate([body[-M:],body,body[:M]])
save('hum',norm(loop,-6),'40k')
# kenney picks -> mono 22k
import shutil
for src,dst in [('click_002','click'),('tick_002','tick'),('switch_002','switch'),('glitch_001','glitch1'),('glitch_002','glitch2'),('glitch_004','glitch3'),('scratch_001','scratch')]:
    f=glob.glob(R+'kenney/**/'+src+'.ogg',recursive=True)[0]
    save(dst,norm(load(f),-6),'48k')
