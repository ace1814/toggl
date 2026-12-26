import re,json,os
B=os.path.dirname(os.path.abspath(__file__))+'/'; P=B+'project/'
site=open(B+'source/site.css').read(); app=open(B+'source/app/focus-index-Cee8jjEU.css').read(); acc=open(B+'source/app/accounts-tailwind.css').read()
C=[]
def hexof(v):
    v=v.strip()
    m=re.fullmatch(r'(\d+) (\d+) (\d+)',v)
    if m: return '#%02x%02x%02x'%tuple(map(int,m.groups()))
    if v=='white': return '#ffffff'
    return v.lower()
def lum(h):
    h=h.lstrip('#'); h=''.join(c*2 for c in h) if len(h)<5 else h
    f=lambda c:(c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4)
    r,g,b=[f(int(h[i:i+2],16)/255) for i in(0,2,4)]; return .2126*r+.7152*g+.0722*b
def cr(a,b):
    x,y=sorted((lum(a),lum(b)),reverse=True); return (x+.05)/(y+.05)
def add(n,l,d=None,u=''): C.append({'name':n,'value':{'light':l,'dark':d or l},'usage':u})
# ---------- website palette
root=''.join(re.findall(r':root\s*\{([^}]*)\}',site))
pal={k:hexof(v) for k,v in re.findall(r'--_colorpalette---([\w-]+):\s*([^;]+);',root)}
PU={'magenta':{'25':'Row hover and the Premium column in the comparison table.','50':'Pink card and panel fill; timer pill time chip.','100':'Icon tiles in menus, active tab on photo, small pill button.','200':'Primary pink button fill, check marks, highlighted card border.','300':'Decorative only: 3.0:1 on cream, too light for body text.','400':'Large accent headings and card titles (24px and up on cream).','500':'Accent text, links and the live-timer dot on light surfaces.','600':'Inline links; icon disc on the dark card.','700':'Headings, nav text and default ink on light surfaces.','800':'Dark button fill, dark cards, wordmark.','900':'Deep aubergine between card and footer.','950':'Footer and darkest hero ground.'},
'lime':{'25':'Lightest lime tint; bullet row ground.','50':'Lime card fill; text on dark-lime buttons.','100':'Main call-to-action fill, icon tiles, plan tags.','200':'Native tag and group underline.','300':'Decorative lines on lime.','400':'Calendar entry titles, 20px and up (4.3:1 on white).','500':'Secondary lime ink.','600':'Text and icons on lime fills; section headings on cream.','700':'Card headings on lime-50.','800':'Dark-lime button fill.','900':'Tooltip ground and dark trust card.','950':'Darkest lime ground.'},
'gray':{'25':'Page background.','50':'Borders, hairlines and the beige hero band.','100':'Stronger borders and FAQ rules.','200':'Dividers on beige.','300':'Muted labels and placeholders only: 2.7:1 on cream, fails for body text.','400':'Counters and tertiary labels (3.8:1 on cream).','500':'Captions on cream and white.','600':'Secondary body copy.','700':'Body copy on cream, white, pink and lime cards.','800':'Strong body ink.','900':'Near-black ground.','950':'Darkest neutral.'}}
for fam in('magenta','lime','gray'):
    for s in ['25','50','100','200','300','400','500','600','700','800','900','950']:
        if f'{fam}--{s}' in pal: add(f'{fam}-{s}',pal[f'{fam}--{s}'],u='Website palette. '+PU[fam][s])
add('white','#ffffff',u='Website palette. Cards and nav pills on the cream page.')
SU={'surface':'Website page background.','surface-1':'Website cards, nav pills and inputs.','surface-2':'Website beige bands, borders and add-on cards.','onsurface':'Website headings on surface, surface-1 and surface-2.','onsurface-soft':'Website body copy on surface, surface-1, pink and lime cards.','onsurface-weaker':'Website muted labels. 2.7:1 on surface: never for text people must read.',
'brand-primary-1':'Pink card fill.','brand-primary-2':'Pink icon tile and active tab.','brand-primary-3':'Primary pink button.','brand-primary-4':'Dark button and dark card.','brand-primary-5':'Footer ground.','brand-onprimary':'Accent text on brand-primary-1 and surface.','brand-onprimary-softer':'Text on brand-primary-4 and brand-primary-5.','brand-onprimary-darker':'Text on brand-primary-2 and brand-primary-3.',
'brand-secondary-1':'Lime card fill.','brand-secondary-2':'Lime call-to-action and icon tile.','brand-secondary-3':'Lime rules and the Native tag.','brand-onsecondary':'Text and icons on any lime fill.','brand-onsecondary-softer':'Text on dark-lime grounds.'}
for k,v in re.findall(r'--_colorsystem---([\w-]+):\s*var\(--_colorpalette---([\w-]+)\)',root):
    n=k.replace('--','-'); t=v.replace('neutral--white','white').replace('--','-')
    if n in SU: C.append({'name':n,'value':{'light':'{%s}'%t,'dark':'{%s}'%t},'usage':SU[n]})
# ---------- app tokens
def block(css,sel):
    d={}
    for s,b in re.findall(r'([^{}]+)\{([^{}]*)\}',css):
        if s.strip().endswith(sel) or s.strip()==sel or sel in s.split(','):
            for k,v in re.findall(r'--([\w-]+):([^;}]+)',b): d.setdefault(k,v)
    return d
L=block(acc,':root'); D=block(acc,'.dark:root'); LF=block(app,':root'); DF=block(app,'.dark:root')
for k,v in LF.items(): L.setdefault(k,v)
for k,v in DF.items(): D.setdefault(k,v)
fl=block(acc,'.focus'); fd=block(acc,'.focus.dark.dark')
ROLE={'foreground':'text and icons','background':'fill','stroke':'border'}
BASE={'foreground-primary':'Main app text and icons on background-primary, -secondary and -tertiary.','foreground-secondary':'Labels and supporting text on background-primary and -secondary.','foreground-tertiary':'Placeholder and decorative icons only. About 2:1 on background-primary: not for text people must read.','foreground-inverted':'Text on background-inverted.','foreground-light':'Text on accent, destructive and dark fills in both themes.','foreground-success':'Success text on background-success and background-primary.','foreground-warning':'Warning text on background-warning and background-primary.','foreground-error':'Error text on background-error and background-primary.',
'background-primary':'Cards, inputs, menus and the main canvas.','background-secondary':'App page ground behind cards.','background-tertiary':'Tracks, wells and disabled fills.','background-inverted':'Inverted chips and tooltips.','background-inverted-secondary':'Quieter inverted fill.','background-on-surface':'Transparent layer for ghost buttons and rows; hover and active add the tint.','background-on-surface-inverted':'The same layer on dark grounds.','background-dark':'Always-dark fill.','background-success':'Success banner or tag fill.','background-warning':'Warning banner or tag fill.','background-error':'Error banner or tag fill.','background-destructive':'Destructive button fill, with foreground-light.','background-affirmative':'Confirm button fill, with foreground-light (4.6:1 light, 3.7:1 dark).','background-stop-timer':'Stop button on a running timer; foreground-light on it is 4.2:1, fine for the icon.',
'stroke-primary':'Hairlines and card borders.','stroke-secondary':'Input and outline-button borders.','stroke-tertiary':'Stronger control borders.','stroke-inverted':'Borders on inverted fills.','stroke-muted':'Faintest divider.','stroke-success':'Success border.','stroke-warning':'Warning border.','stroke-error':'Error border on inputs.',
'foreground-accent':'Accent text and icons on background-primary.','background-accent':'Primary button fill, with foreground-light in light mode and foreground-inverted in dark.','background-muted':'Selected row, active nav item and accent tag fill. foreground-accent on it is 4.2:1 in light, so keep that text at 14px semibold or larger.','stroke-accent':'Border on background-muted.'}
ST={'hover':'hover','active':'pressed','disabled':'disabled'}
def emit(names,l,d,pre=''):
    for n in names:
        if n not in l or 'var(' in l[n]: continue
        m=re.match(r'(.*)-(hover|active|disabled)$',n); b=m[1] if m else n
        u=(f'App. {ST[m[2]].capitalize()} state of {pre}{b}.' if m else 'App. '+BASE.get(b,''))
        add(pre+n,hexof(l[n]),hexof(d.get(n,l[n])),u)
core=[k for k in L if re.match(r'(foreground|background|stroke)-(?!data|accent|muted)',k) or k.startswith('stroke-muted')]
emit(core,L,D)
acck=[k for k in fl if re.match(r'(foreground|background|stroke)-(accent|muted)',k)]
emit([k for k in acck if k not in core],fl,fd)
for th,desc in [('track','Toggl Track'),('plan','Toggl Plan'),('work','Toggl Work'),('toggl','Toggl company')]:
    a=block(acc,'.'+th); b=block(acc,f'.{th}.dark.dark')
    for k,what in [('background-accent','accent fill'),('background-accent-hover','accent fill on hover'),('foreground-accent','accent text on background-primary'),('background-muted','tint fill'),('stroke-accent','border on the tint')]:
        add(f'{th}-{k}',hexof(a[k]),hexof(b[k]),f'App. {desc} {what}. Swap for the matching {k} token to theme that product.')
for k,u in [('color-gold','Gold accent in the app.'),('color-setup-canvas','Onboarding page ground.'),('color-setup-heading','Onboarding headings.'),('color-setup-highlight','Onboarding highlight.'),('color-setup-progress','Onboarding progress bar.')]:
    v=[x for x in re.findall('--'+k+r':([^;}]+)',app)]
    if v: add(k.replace('color-',''),hexof(v[0]),hexof(v[1]) if len(v)>1 else None,'App. '+u)
# ---------- project colours, measured in the signed-in app
for n,v in [('red','#dd3919'),('pink','#e54c87'),('purple','#9447e1'),('indigo','#5252d6'),('blue','#5aa4d8'),('olive','#79a02c'),('teal','#1da58c'),('gold','#c7a600'),('orange','#fa9200'),('green','#1ab233'),('magenta','#e024e0'),('grey','#6c6c7a')]:
    add('project-'+n,v,None,f'App. {n.capitalize()} swatch in the project colour picker.')
for n,l,d,u in [('project-teal-icon','#1da58c','#36d3b6','Folder icon and dot of a teal project.'),('project-teal-fill','#157967','#36d3b6','Calendar entry of a teal project. Text on it is foreground-inverted.'),('project-teal-text','#0e4e42','#c6ece5','Name of a teal project.'),('project-teal-soft','#e9fbf8','#10302a','Project chip fill in the entry editor. The dark value is read from a screenshot, so it is close, not exact.'),('project-magenta-icon','#e024e0','#e47ce4','Folder icon and dot of a magenta project.'),('project-magenta-text','#8a148a','#eebfee','Name of a magenta project.'),('sidebar','#f5f5f5','#000000','App sidebar ground.'),('sidebar-field','#e9e8e8','#1c1a1c','Ask Toggl AI button in the sidebar.'),('chart-teal','#1da58c','#1da58c','Teal project bars in report charts, both themes.'),('chart-none','#754400','#754400','Time without a project in report charts.'),('switch-off','#00000099','#ffffff80','Switch track when off.')]: add(n,l,d,'App. '+u)
seen=set(); C2=[]
for t in C:
    if t['name'] in seen: continue
    seen.add(t['name']); C2.append(t)
bad=[t for t in C2 if not re.match(r'^(#[0-9a-f]{3,8}|\{[\w-]+\})$',t['value']['light']) or not re.match(r'^(#[0-9a-f]{3,8}|\{[\w-]+\})$',t['value']['dark'])]
print(len(C2),'colors; bad:',[(t['name'],t['value']) for t in bad][:8])
R=lambda x:x
def st(n,fs,lh,w,ls=None,u='',s=None,fam=None):
    o={'name':n,'fontSize':fs,'lineHeight':lh,'fontWeight':w,'usage':u}
    if ls:o['letterSpacing']=ls
    if s:o['sample']=s
    if fam:o['family']=fam
    return o
T={'fonts':[],'families':{'soft':'"Aeonik Soft", "Aeoniksoft", "Figtree", Arial, sans-serif','body':'"Aeonik", "Figtree", Arial, sans-serif','app':'"Inter", Arial, sans-serif','app-display':'"GT Haptik", "Figtree", "Inter", sans-serif'},
'groups':[{'name':'Website headings','family':'soft','styles':[
 st('title-0','156px',.95,500,'-0.02em','Oversized numbers such as 99.99%.','99.99%'),
 st('title-1','84px',.95,500,'-0.02em','Home hero and stat numbers.','The time tracker millions trust'),
 st('title-2','68px',1,600,'-0.01em','Section headlines.','Everything your time can tell you'),
 st('title-3','46px',1,500,None,'Card and sub-section headings, prices.','Track project performance'),
 st('title-4','34px',1,600,'0.01em','Audience card titles.','For freelancers'),
 st('title-5','28px',1.15,500,'0.01em','App cards and feature tabs.','Weekly design meeting'),
 st('title-6','24px',1.15,500,'0.01em','Card conclusions and FAQ-size leads.','Cross-platform tracking'),
 st('title-7','20px',1.2,500,'0.01em','Calendar entries.','Brainstorm session')]},
{'name':'Website text','family':'body','styles':[
 st('text-1','24px',1.3,400,'0.01em','Hero sub-heading.','Toggl gives teams the time data they need'),
 st('text-1-medium','18px',1.3,500,'0.01em','Menu headings, table groups and quotes.','Automated Time Tracking'),
 st('text-2','20px',1.5,400,'0.01em','Body copy in cards and sections.','Track time, bill accurately, and never miss a billable moment.'),
 st('text-2-medium','16px',1.5,500,'0.01em','Nav labels, list rows, card labels.','Billable rates, revenue and profitability reports'),
 st('text-button','16px',1,500,'-0.01em','Button labels. Large buttons use 24px.','Start tracking for free','soft'),
 st('text-3','14px',1.3,400,'0.01em','Captions, table cells, chips.','per user per month'),
 st('text-tag','14px',1.5,600,'0.01em','Plan tags and eyebrows.','Best value'),
 st('text-tag-small','12px',1.2,500,None,'Small pills such as Native and Extension.','Extension','soft')]},
{'name':'App headings','family':'app-display','styles':[
 st('h1','45px',1.42,700,None,'Rare full-page app titles.','Log in and get focused!'),
 st('h2','24px',1.5,700,None,'Large display titles only. Page titles in the app are h3.','Log in'),
 st('h3','20px',1.6,600,None,'Page titles, report numbers and empty-state titles.','Reports','app'),
 st('h4','16px',1.5,600,None,'Dialog titles and section titles.','New project','app'),
 st('h5','14px',1.43,600,None,'Button labels and strong rows.','Log in via email','app'),
 st('h6','11px',1.46,600,'0.02rem','Uppercase field and column labels.','EMAIL','app')]},
{'name':'App text','family':'app','styles':[
 st('p1','14px',1.43,500,None,'Default app text. Body weight is 500, not 400.','Landing page designs'),
 st('body-compact','13px',1.34,500,None,'Dense tables.','Data analysis'),
 st('p2','12px',1.34,500,None,'Supporting text and metadata.','Reset password'),
 st('caption','11px',1.3,500,None,'Smallest readable text.','Updated just now')]}]}
sp=[('space-0-5',2,'Icon nudge.'),('space-1',4,'Tag and segmented-control padding.'),('space-2',8,'Gap between bullets, icon and label.'),('space-3',12,'Input side padding in the app; tight gaps.'),('space-4',16,'Card padding on small cards; plan columns.'),('space-5',20,'Site grid gutter.'),('space-6',24,'Button side padding; card padding.'),('space-7',28,'Inset of the hairline frame on large cards.'),('space-8',32,'Add-on card padding; large button side padding.'),('space-10',40,'Site page margin; feature cell padding.'),('space-12',48,'Large card padding.'),('space-16',64,'Sign-up panel padding.'),
('section-xxs',24,'Section padding, smallest.'),('section-xs',68,'Section padding, extra small.'),('section-s',80,'Section padding, small.'),('section-m',96,'Section padding, default.'),('section-l',120,'Section padding, large.'),('section-xl',144,'Section padding, extra large.'),('section-xxl',164,'Section padding, largest.')]
rad=[('site-radius-xs',6,'Website tags, menu icon tiles.'),('site-radius-s',8,'Website inner panels, inputs, icon tiles.'),('site-radius-m',12,'Website calendar cards, tabs, stat cards.'),('site-radius-l',16,'Website large cards and menus.'),('site-radius-full',500,'Website buttons, nav pills, chips.'),('app-radius-sm',4,'App links, checkboxes and small tags.'),('app-radius',8,'App default: buttons, inputs, cards.'),('app-radius-md',20,'App large panels.'),('app-radius-lg',32,'App largest rounding.'),('setup-radius-tile',6,'Onboarding tiles.'),('setup-radius-card',16,'Onboarding cards.')]
sh=[('shadow-nav','0 0 24px 0 rgba(0,0,0,0.06)','Website nav pills.'),('shadow-pill','0 12px 32px 0 rgba(24,6,27,0.12)','Website floating timer pill.'),('shadow-timer','0 6px 12px 0 rgba(55,8,62,0.08)','Website timer bar.'),('shadow-pink','0 2px 32px 0 rgba(236,132,255,0.08)','Glow on the highlighted calendar card.'),
('raised-10',{'light':'0 1px 3px 0 #00000014','dark':'0 1px 3px 0 #00000052'},'App resting cards.'),('raised-20',{'light':'0 2px 6px 0 #00000029','dark':'0 2px 6px 0 #00000063'},'App menus and popovers.'),('raised-50',{'light':'0 4px 16px 0 #0000003d','dark':'0 4px 16px 0 #00000080'},'App dialogs.'),('shadow-setup','0 4px 10px #a84c9d0d','Onboarding cards.')]
tok=lambda L,px=True:{'tokens':[{'name':n,'value':(f'{v}px' if px else v),'usage':u} for n,v,u in L]}
out={'name':'Toggl','version':1,'color':{'themes':[{'id':'light','name':'Light'},{'id':'dark','name':'Dark (app only)'}],'tokens':C2},'type':T,'spacing':tok(sp),'radius':tok(rad),'shadow':tok(sh,False),
'duration':{'tokens':[{'name':'duration-fast','value':'150ms','usage':'App default for hover and menus.'},{'name':'duration-site','value':'333ms','usage':'Website button colour and disc.'},{'name':'duration-reveal','value':'400ms','usage':'Website timer pill reveal.'}]},
'easing':{'tokens':[{'name':'ease-app','value':'cubic-bezier(.4,0,.2,1)','usage':'App default.'},{'name':'ease-site','value':'cubic-bezier(.48,1,.52,1)','usage':'Website buttons.'},{'name':'ease-out-back','value':'cubic-bezier(.34,1.4,.64,1)','usage':'App pop-in with slight overshoot.'}]},
'breakpoint':{'tokens':[{'name':'site-tablet','value':'991px','usage':'Below this the site stops scaling with the viewport and uses a fixed 16px root.'},{'name':'site-phone-landscape','value':'767px','usage':'Nav collapses to a menu.'},{'name':'site-phone','value':'479px','usage':'Single column.'},{'name':'app-sm','value':'640px','usage':'App small.'},{'name':'app-md','value':'768px','usage':'App medium.'},{'name':'app-lg','value':'1024px','usage':'App large.'},{'name':'app-xl','value':'1280px','usage':'App extra large.'}]}}
os.makedirs(P,exist_ok=True); json.dump(out,open(P+'tokens.json','w'),indent=1)
# compiled css
val={t['name']:t['value'] for t in C2}
f=lambda v:re.sub(r'^\{(.*)\}$',r'var(--\1)',v)
css='/* Toggl — generated from tokens.json */\n:root, [data-theme="light"] {\n'+''.join(f"  --{t['name']}: {f(t['value']['light'])};\n" for t in C2)
sv=lambda v,th:v if isinstance(v,str) else v[th]
css+=''.join(f"  --{n}: {sv(v,'light')};\n" for n,v,_ in sh)+'}\n[data-theme="dark"] {\n'+''.join(f"  --{t['name']}: {f(t['value']['dark'])};\n" for t in C2 if t['value']['dark']!=t['value']['light'] or '{' in t['value']['dark'])+''.join(f"  --{n}: {sv(v,'dark')};\n" for n,v,_ in sh if not isinstance(v,str))+'}\n:root {\n'
for k in('spacing','radius','duration','easing','breakpoint'): css+=''.join(f"  --{t['name']}: {t['value']};\n" for t in out[k]['tokens'])
css+=''.join(f'  --font-{k}: {v};\n' for k,v in T['families'].items())+'}\n'
for g in T['groups']:
    for s in g['styles']:
        css+=f".{s['name']} {{ font-family: var(--font-{s.get('family',g['family'])}); font-size: {s['fontSize']}; line-height: {s['lineHeight']}; font-weight: {s['fontWeight']};"+(f" letter-spacing: {s['letterSpacing']};" if 'letterSpacing' in s else '')+' }\n'
open(P+'tokens.css','w').write(css)
def rs(n,th):
    v=val[n][th]; 
    while v.startswith('{'): v=val[v[1:-1]][th]
    return v
pairs=[('onsurface','surface'),('onsurface-soft','surface'),('onsurface-weaker','surface'),('brand-onprimary','surface'),('brand-onprimary','brand-primary-1'),('brand-onprimary-darker','brand-primary-3'),('brand-onsecondary','brand-secondary-2'),('magenta-400','surface'),('magenta-300','surface'),('lime-400','white'),('gray-400','surface'),('gray-500','surface'),('magenta-200','white'),('foreground-primary','background-primary'),('foreground-secondary','background-secondary'),('foreground-tertiary','background-primary'),('foreground-light','background-accent'),('foreground-inverted','background-accent'),('foreground-accent','background-primary'),('foreground-accent','background-muted'),('foreground-light','background-destructive'),('foreground-light','background-affirmative'),('foreground-light','background-stop-timer'),('foreground-success','background-success'),('foreground-warning','background-warning'),('foreground-error','background-error'),('stroke-secondary','background-primary')]
for a,b in pairs: print(f"{a} on {b}: {cr(rs(a,'light')[:7],rs(b,'light')[:7]):.1f} / dark {cr(rs(a,'dark')[:7],rs(b,'dark')[:7]):.1f}")
