#!/usr/bin/env python3
"""
Contrôle de la « grille invisible » du site public.

Règle : le contenu est posé sur 12 colonnes dans le conteneur de la page (1180 px, gouttière 24 px).
Chaque cadre posé directement sur la page (carte, photo, formulaire…) doit avoir son bord gauche ET son bord droit
sur une ligne de colonne (à 1,5 px près). Un cadre à 3 colonnes de 4 colonnes chacune, deux cadres de 6 colonnes,
un panneau de 5 + un de 7… tombent tous sur les lignes si l'espace entre cadres vaut la gouttière.

Lancement (site déjà démarré, voir README) :  python3 scripts/audit-visuel/audit_grille.py [largeur]
Variables : SAB_URL, CHROME.
Les bandeaux pleine largeur et l'image de fond du hero d'accueil sont exclus (ils ne sont pas dans la grille).
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seed_client import client_init_script
from playwright.sync_api import sync_playwright
ADM = os.environ.get('ADMIN_BASE', '/masculin/administrateur')  # adresse de l'administration (NUXT_PUBLIC_ADMIN_PATH)

BASE = os.environ.get('MASC_URL', os.environ.get('SAB_URL', 'http://localhost:3061'))
PAGES = ['/', '/services', '/boutique', '/a-propos', '/conseils', '/club', '/contact', '/reservation', '/panier', '/connexion', ADM + '/connexion', '/inscription', '/mot-de-passe-oublie', '/mon-espace', '/mon-espace/adresses', '/mon-espace/commandes', '/mon-espace/commandes/1', '/paiement/2']
W = int(sys.argv[1]) if len(sys.argv) > 1 else 1440
GUTTER = 24
TOL = 1.5

JS = """([gutter0, tol]) => { let gutter=gutter0;
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'&&c.opacity!=='0'};
 gutter=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--grid-gutter'))||gutter;
 const cont=document.querySelector('main .container'); if(!cont) return null;
 const cr=cont.getBoundingClientRect(); const L=cr.left, Wd=cr.width;
 // la largeur utile du conteneur = sans son rembourrage
 const cs=getComputedStyle(cont); const padL=parseFloat(cs.paddingLeft)||0, padR=parseFloat(cs.paddingRight)||0;
 const left=L+padL, width=Wd-padL-padR, colW=(width-11*gutter)/12;
 const lines=[]; for(let k=0;k<12;k++){lines.push(left+k*(colW+gutter)); lines.push(left+k*(colW+gutter)+colW);}
 const onLine=x=>lines.some(l=>Math.abs(l-x)<=tol);
 const isBox=e=>{const c=getComputedStyle(e); const br=parseFloat(c.borderTopLeftRadius)||0; if(br<14) return false;
   const hasBox=(c.boxShadow&&c.boxShadow!=='none')||parseFloat(c.borderTopWidth)>0||(c.backgroundColor&&c.backgroundColor!=='rgba(0, 0, 0, 0)')||e.tagName==='IMG'||e.tagName==='IFRAME';
   const r=e.getBoundingClientRect(); return hasBox&&r.width>=120&&r.height>=60;};
 const out=[]; const all=[...document.querySelectorAll('main *')].filter(vis).filter(isBox);
 const set=new Set(all);
 for(const e of all){
   // seulement les cadres « de premier niveau » : aucun ancêtre n'est lui-même un cadre
   let p=e.parentElement, nested=false; while(p&&p.tagName!=='MAIN'){ if(set.has(p)){nested=true;break;} p=p.parentElement; }
   if(nested) continue;
   if(e.closest('.sx-hero,.page-hero,.sx-cart-hero')) continue;
   const r=e.getBoundingClientRect(); if(r.width>=window.innerWidth-2) continue; // pleine largeur : hors grille
   out.push({cls:(e.className&&e.className.toString().split(' ').slice(0,2).join('.'))||e.tagName.toLowerCase(),l:Math.round(r.left),r:Math.round(r.right),
     okL:onLine(r.left),okR:onLine(r.right)});
 }
 return {left:Math.round(left),width:Math.round(width),colW:Math.round(colW*10)/10,boxes:out};}"""

def main():
    bad_total = 0; total = 0
    with sync_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME'): kw['executable_path'] = os.environ['CHROME']
        elif os.path.exists('/usr/bin/google-chrome'): kw['executable_path'] = '/usr/bin/google-chrome'
        b = p.chromium.launch(**kw)
        ctx = b.new_context(viewport={'width': W, 'height': 900}, locale='fr-FR'); pg_public = ctx.new_page()
        # « Mon espace » demande un client connecté (données fictives) : contexte à part, les autres pages restent visiteurs
        ctx_client = b.new_context(viewport={'width': W, 'height': 900}, locale='fr-FR'); ctx_client.add_init_script(client_init_script()); pg_client = ctx_client.new_page()
        for u in PAGES:
            pg = pg_client if u.startswith(('/mon-espace', '/paiement')) else pg_public
            pg.goto(BASE + u, wait_until='networkidle'); pg.wait_for_timeout(400)
            try: pg.get_by_text('Continuer sans me connecter').click(timeout=300)
            except Exception: pass
            # l'apparition douce cache les cadres plus bas dans la page : on la coupe pour les mesurer tous
            pg.evaluate("document.documentElement.classList.remove('reveal-on')"); pg.wait_for_timeout(150)
            d = pg.evaluate(JS, [GUTTER, TOL])
            if not d: print(f'{u:14} (pas de conteneur)'); continue
            bad = [x for x in d['boxes'] if not (x['okL'] and x['okR'])]
            total += len(d['boxes']); bad_total += len(bad)
            print(f"{u:14} conteneur {d['left']}→{d['left']+d['width']} px, colonne {d['colW']} px : {len(d['boxes'])-len(bad)}/{len(d['boxes'])} cadres sur la grille")
            for x in bad[:int(os.environ.get("SAB_MAX","6"))]: print(f"      hors grille : {x['cls']:36} {x['l']}→{x['r']}  (gauche {'ok' if x['okL'] else 'NON'}, droite {'ok' if x['okR'] else 'NON'})")
        b.close()
    print(f'\nTotal à {W} px : {total-bad_total}/{total} cadres sur la grille')
    sys.exit(1 if bad_total else 0)

if __name__ == '__main__':
    main()
