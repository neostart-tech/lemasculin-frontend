#!/usr/bin/env python3
"""
Contrôle visuel de TOUTES les pages (site public + admin) avec les mêmes règles.
Sert de garde-fou : à relancer après chaque changement de style, pour ne pas retrouver
les mêmes défauts (titres de tailles différentes, champs désalignés, boutons collés, débordements...) ailleurs.

Prérequis : pip install playwright && playwright install chromium
Lancement :
    1) démarrer le site en mode démonstration :
         NUXT_PUBLIC_ADMIN_MOCK=true npx nuxt build && PORT=3055 NUXT_PUBLIC_ADMIN_MOCK=true node .output/server/index.mjs
    2) python3 scripts/audit-visuel/audit_visuel.py
Variables facultatives : SAB_URL (défaut http://localhost:3055), CHROME (chemin d'un Chrome déjà installé).
Résultat : une ligne OK/ÉCHEC par règle, puis le détail des pages en échec. Code de sortie 1 s'il y a un échec.
"""
import os, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seed_client import client_init_script, orders_init_script
from playwright.sync_api import sync_playwright
ADM = os.environ.get('ADMIN_BASE', '/masculin/administrateur')  # adresse de l'administration (NUXT_PUBLIC_ADMIN_PATH)

BASE = os.environ.get('MASC_URL', os.environ.get('SAB_URL', 'http://localhost:3061'))
PUBLIC = ['/', '/services', '/boutique', '/a-propos', '/conseils', '/club', '/contact', '/reservation', '/panier', '/connexion', ADM + '/connexion', '/inscription', '/mot-de-passe-oublie',
          '/reinitialiser-mot-de-passe?email=demo@exemple.com&token=essai', '/mentions-legales', '/confidentialite']
# « Mon espace » demande une cliente connectée : seed_client.py en crée une (données fictives).
CLIENT = ['/mon-espace', '/mon-espace/factures/2', '/mon-espace/adresses', '/mon-espace/commandes', '/mon-espace/commandes/1', '/mon-espace/commandes/3', '/paiement/2']
ADMIN = [ADM, ADM + '/rapports', ADM + '/rendez-vous', ADM + '/rendez-vous/planning', ADM + '/rendez-vous/nouveau', ADM + '/disponibilites',
         ADM + '/commandes', ADM + '/commandes/1', ADM + '/factures', ADM + '/factures/nouvelle',
         ADM + '/clients', ADM + '/clients/nouveau', ADM + '/clients/badges', ADM + '/passages', ADM + '/passages/nouveau',
         ADM + '/abonnements', ADM + '/abonnements/nouveau', ADM + '/parrainage', ADM + '/parrainage/nouveau',
         ADM + '/soins', ADM + '/soins/nouveau', ADM + '/forfaits', ADM + '/forfaits/nouveau', ADM + '/produits', ADM + '/produits/nouveau',
         ADM + '/galerie', ADM + '/galerie/nouveau', ADM + '/conseils', ADM + '/conseils/nouveau', ADM + '/avis', ADM + '/messages', ADM + '/comptes',
         ADM + '/site', ADM + '/utilisateurs', ADM + '/utilisateurs/nouveau']
FONTS = ['bodoni moda', 'jost']          # la charte : titres (Bodoni Moda) et textes (Jost) ; Yellowtail reste propre à Sab
CTRL = "input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([type=range]), select, textarea"

PAGE_JS = """(ctrlSel) => {
 const FONTS=%s;
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'};
 const px=e=>parseFloat(getComputedStyle(e).fontSize);
 const out={h1:[],h2:{},fonts:[],ctrl:[],bars:[],edge:[],overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
 for(const e of document.querySelectorAll('main h1')) if(vis(e)) out.h1.push(px(e));
 for(const e of document.querySelectorAll('main h2')) if(vis(e)){const k=(e.className||'').toString().split(' ')[0]||'(sans classe)'; (out.h2[k]=out.h2[k]||new Set()).add(px(e));}
 for(const k in out.h2) out.h2[k]=[...out.h2[k]];
 // polices hors charte (texte visible de plus de 3 caractères)
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
 while(n=w.nextNode()){const t=n.textContent.trim(); const el=n.parentElement; if(t.length<=3||!el||!vis(el)||['SCRIPT','STYLE','NOSCRIPT','CODE'].includes(el.tagName)) continue;
   const fam=getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g,'').trim().toLowerCase();
   if(!FONTS.some(f=>fam.startsWith(f))) out.fonts.push(fam+' : '+t.slice(0,30));}
 // champs côte à côte (dans le même cadre) : même haut, même hauteur
 const ctl=[...document.querySelectorAll(ctrlSel)].filter(vis).filter(e=>e.tagName!=='TEXTAREA').map(e=>{const r=e.getBoundingClientRect();return {e,id:e.id||e.name||e.type,top:r.top+scrollY,bot:r.bottom+scrollY,l:r.left,r:r.right,h:r.height,card:e.closest('.ad-card,form,section')}});
 for(let i=0;i<ctl.length;i++)for(let j=i+1;j<ctl.length;j++){const a=ctl[i],b=ctl[j]; if(a.card!==b.card) continue;
   if(a.r<=b.l+2||b.r<=a.l+2){const ov=Math.min(a.bot,b.bot)-Math.max(a.top,b.top); if(ov>0.5*Math.min(a.h,b.h)&&(Math.abs(a.top-b.top)>2||Math.abs(a.h-b.h)>2)) out.ctrl.push(a.id+' / '+b.id);}}
 // barres de boutons : espace entre boutons et avec le bloc au-dessus
 for(const bar of document.querySelectorAll('.ad-new-actions,.ad-form-actions,.ad-hours-actions')){ if(!vis(bar)) continue;
   const bt=[...bar.querySelectorAll('button,a.ad-btn')].filter(vis).map(b=>b.getBoundingClientRect()); const p=bar.previousElementSibling;
   for(let i=1;i<bt.length;i++) if(Math.abs(bt[i].top-bt[i-1].top)<6&&bt[i].left-bt[i-1].right<8) out.bars.push('boutons collés ('+Math.round(bt[i].left-bt[i-1].right)+' px)');
   if(p&&!bar.className.includes('form-actions')&&getComputedStyle(bar).position!=='sticky'){const g=bar.getBoundingClientRect().top-p.getBoundingClientRect().bottom; if(g>=0&&g<16) out.bars.push('barre collée au bloc du dessus ('+Math.round(g)+' px)');}}
 // un champ ou bouton ne doit pas coller au bord de son cadre
 for(const card of document.querySelectorAll('.ad-card')){ if(!vis(card)) continue; const cr=card.getBoundingClientRect();
   for(const e of card.querySelectorAll(ctrlSel+',.ad-btn')){ if(!vis(e)||e.closest('details:not([open])')) continue; const r=e.getBoundingClientRect();
     if(cr.right-r.right<8||r.left-cr.left<8) {out.edge.push((e.id||e.className.toString().split(' ')[0]||e.tagName)+' à '+Math.round(Math.min(cr.right-r.right,r.left-cr.left))+' px du bord'); break;}}}
 return out;}""" % str(FONTS)

def visit(ctx, path):
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:100]))
    pg.on('console', lambda m: errs.append(m.text[:100]) if m.type == 'error' and 'Failed to load resource' not in m.text and 'maps' not in m.text.lower() else None)
    pg.goto(BASE + path, wait_until='networkidle'); pg.wait_for_timeout(350)
    try: pg.get_by_text('Continuer sans me connecter').click(timeout=300)
    except Exception: pass
    d = pg.evaluate(PAGE_JS, CTRL); d['errs'] = errs; pg.close(); return d

def main():
    fails = collections.defaultdict(list)
    sizes = collections.defaultdict(lambda: collections.defaultdict(set))
    with sync_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME'): kw['executable_path'] = os.environ['CHROME']
        elif os.path.exists('/usr/bin/google-chrome'): kw['executable_path'] = '/usr/bin/google-chrome'
        b = p.chromium.launch(**kw)
        for zone, pages, widths in (('public', PUBLIC, (1440, 1280, 390)), ('client', CLIENT, (1440, 1280, 390)), ('admin', ADMIN, (1536, 1366, 1280, 390))):
            for w in widths:
                ctx = b.new_context(viewport={'width': w, 'height': 900}, locale='fr-FR')
                ctx.add_init_script("try{localStorage.setItem('masc-admin-theme','light');localStorage.setItem('masc-admin-nav','full')}catch(e){}")
                if zone == 'client': ctx.add_init_script(client_init_script())
                if zone == 'admin': ctx.add_init_script(orders_init_script())
                for path in pages:
                    try: d = visit(ctx, path)
                    except Exception as e: fails['page illisible'].append(f'{zone} {w}px {path} : {str(e)[:60]}'); continue
                    tag = f'{zone} {w}px {path}'
                    for s in d['h1']: sizes[(zone, w)]['h1'].add(round(s, 1))
                    for k, v in d['h2'].items():
                        for s in v: sizes[(zone, w)]['h2 ' + k].add(round(s, 1))
                    if d['overflow'] > 0: fails['débordement horizontal'].append(f'{tag} ({d["overflow"]} px)')
                    if d['errs']: fails['erreur console'].append(f'{tag} : {d["errs"][0]}')
                    for f in d['fonts'][:2]: fails['police hors charte'].append(f'{tag} : {f}')
                    for c in d['ctrl'][:2]: fails['champs côte à côte désalignés'].append(f'{tag} : {c}')
                    for x in d['bars'][:2]: fails['barre de boutons'].append(f'{tag} : {x}')
                    for x in d['edge'][:2]: fails['champ collé au bord du cadre'].append(f'{tag} : {x}')
                ctx.close()
        b.close()
    # un seul h1 ; h2 : au plus 2 tailles sur le site public (titre de section / titre de carte),
    # et dans l'admin une taille pour les titres de cartes et de sections, une pour les messages (« Aucun client… »)
    for (zone, w), d in sizes.items():
        if len(d['h1']) > 1: fails['titres h1 de tailles différentes'].append(f'{zone} {w}px : {sorted(d["h1"])}')
        if zone in ('public', 'client'):
            allh2 = set().union(*[v for k, v in d.items() if k.startswith('h2 ')] or [set()])
            if len(allh2) > 2: fails['titres h2 de même rôle, tailles différentes'].append(f'{zone} {w}px : {sorted(allh2)}')
        else:
            cartes = set().union(*[v for k, v in d.items() if k in ('h2 ad-card-title', 'h2 ad-section-title')] or [set()])
            if len(cartes) > 1: fails['titres h2 de même rôle, tailles différentes'].append(f'{zone} {w}px titres de cartes : {sorted(cartes)}')
            if len(d.get('h2 (sans classe)', set())) > 1: fails['titres h2 de même rôle, tailles différentes'].append(f'{zone} {w}px messages : {sorted(d["h2 (sans classe)"])}')
    rules = ['titres h1 de tailles différentes', 'titres h2 de même rôle, tailles différentes', 'police hors charte', 'débordement horizontal',
             'erreur console', 'champs côte à côte désalignés', 'barre de boutons', 'champ collé au bord du cadre', 'page illisible']
    bad = 0
    for r in rules:
        print(('ÉCHEC ' if fails[r] else 'OK    ') + r + (f' ({len(fails[r])})' if fails[r] else ''))
        for line in fails[r][:8]: print('        -', line)
        bad += bool(fails[r])
    print('\nTailles relevées :')
    for (zone, w), d in sorted(sizes.items()): print(f'  {zone} {w}px :', {k: sorted(v) for k, v in sorted(d.items())})
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
