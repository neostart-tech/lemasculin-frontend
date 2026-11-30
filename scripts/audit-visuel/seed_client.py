"""
Un client connecté avec des données d'exemple (mode démonstration), pour auditer « Mon espace » sans passer par l'inscription.
Les noms et numéros sont fictifs. Utilisé par audit_visuel.py et audit_grille.py :  ctx.add_init_script(client_init_script())
"""
import datetime, json


def _day(offset):
    d = datetime.date.today() + datetime.timedelta(days=offset)
    while d.weekday() == 6:      # le salon est fermé le dimanche par défaut
        d += datetime.timedelta(days=1)
    return d.isoformat()


def orders_data(phone='+228 90 11 22 33'):
    """Commandes et zones de livraison d'exemple (fictives), pour auditer les pages « Commandes »."""
    def order(i, status, reception, staff=None):
        fee = 1500 if reception == 'delivery' else 0
        lines = [{'product_id': 11, 'name': 'Produit test', 'quantity': 2, 'unit_price': 4500}, {'product_id': 12, 'name': 'Autre produit test', 'quantity': 1, 'unit_price': 8000}]
        return {'id': i, 'number': 'CO-2026-000%d' % i, 'account_id': 1, 'status': status, 'reception': reception, 'lines': lines, 'subtotal': 17000, 'delivery_fee': fee, 'total': 17000 + fee,
                'zone_name': 'Zone test' if fee else None, 'delivery_delay': 'Dans la journée' if fee else None,
                'delivery': {'address': 'Quartier test, Lomé', 'recipient': 'Client Démo', 'phone': phone} if fee else None,
                'payment_method': 'mixx', 'payment_url': None, 'client_id': 1, 'client_name': 'Client Démo', 'client_phone': phone, 'invoice_id': None,
                'staff_id': staff[0] if staff else None, 'staff_name': staff[1] if staff else None,
                'paid_on': _day(-1) if status in ('paid', 'ready', 'completed') else None, 'created_at': _day(-1) + 'T10:00:00+00:00'}
    return {'masc-demo-orders': [order(1, 'paid', 'delivery', (2, 'Employé A')), order(2, 'pending_payment', 'pickup'), order(3, 'payment_failed', 'pickup'), order(4, 'paid', 'pickup')],
            'masc-admin-mock-delivery-zones': [{'id': 1, 'name': 'Zone test', 'fee': 1500, 'delay': 'Dans la journée'}, {'id': 2, 'name': 'Autre zone test', 'fee': 2500, 'delay': ''}]}


def orders_init_script():
    return "try{const d=%s;for(const k in d)localStorage.setItem(k,JSON.stringify(d[k]))}catch(e){}" % json.dumps(orders_data())


def client_init_script():
    phone = '+228 90 11 22 33'
    visits = [{'id': i, 'client_id': 1, 'client_name': 'Client Démo', 'client_phone': phone, 'service_id': 24, 'service_name': 'Soin test', 'staff_id': 2,
               'staff_name': 'Employé A', 'amount': '0' if i == 1 else '5000', 'visited_on': _day(-60 + i), 'reservation_id': None,
               'subscription_id': 1 if i == 1 else None, 'discount_amount': None, 'referral_tier_id': None, 'payment_method': None,
               'created_at': _day(-60 + i) + 'T10:00:00+00:00'} for i in range(1, 7)]
    line = {'kind': 'service', 'label': 'Soin test', 'quantity': 1, 'duration_minutes': 60, 'unit_price': 5000}
    product = {'kind': 'product', 'label': 'Produit test', 'quantity': 2, 'unit_price': 3000, 'duration_minutes': None}
    invoices = [{'id': 1, 'number': 'FA-2026-0001', 'issued_on': _day(-3), 'client_id': 1, 'client_name': 'Client Démo', 'client_phone': phone, 'lines': [line],
                 'discount': 0, 'total': 5000, 'status': 'unpaid', 'payment_method': None, 'payment_reference': None, 'paid_on': None, 'delivery': None,
                 'note': None, 'visit_id': None, 'created_at': _day(-3) + 'T10:00:00+00:00'},
                {'id': 2, 'number': 'FA-2026-0002', 'issued_on': _day(-3), 'client_id': 1, 'client_name': 'Client Démo', 'client_phone': phone, 'lines': [line, product],
                 'discount': 0, 'total': 11000, 'status': 'paid', 'payment_method': 'cash', 'payment_reference': None, 'paid_on': _day(-3),
                 'delivery': {'address': 'Rue test, Lomé', 'phone': phone}, 'note': None, 'visit_id': None, 'created_at': _day(-3) + 'T10:00:00+00:00'}]
    reservations = [{'id': 1, 'service_id': 24, 'service_name': 'Soin test', 'nom': 'Client Démo', 'tel': phone, 'scheduled_at': _day(3) + 'T10:00:00+00:00',
                     'total_price': '5000', 'status': 'confirmed', 'note': None, 'created_at': _day(-2) + 'T08:00:00+00:00', 'promo_code': None,
                     'duration_minutes': 60, 'staff_id': 2, 'staff_name': 'Employé A'},
                    {'id': 2, 'service_id': 24, 'service_name': 'Soin test', 'nom': 'Client Démo', 'tel': phone, 'scheduled_at': _day(-10) + 'T10:00:00+00:00',
                     'total_price': '5000', 'status': 'completed', 'note': None, 'created_at': _day(-12) + 'T08:00:00+00:00', 'promo_code': None,
                     'duration_minutes': 60, 'staff_id': 2, 'staff_name': 'Employé A'}]
    data = {
        'masc-demo-accounts': [{'id': 1, 'name': 'Client Démo', 'email': 'demo@exemple.com', 'phone': phone, 'salt': 'x', 'hash': 'x', 'active': True, 'client_id': 1, 'created_at': _day(-90) + 'T08:00:00+00:00'}],
        'masc-admin-mock-clients': [{'id': 1, 'name': 'Client Démo', 'phone': phone, 'note': None, 'created_at': _day(-90) + 'T08:00:00+00:00'},
                                   {'id': 2, 'name': 'Filleul Démo', 'phone': '+228 90 44 55 66', 'note': None, 'created_at': _day(-30) + 'T08:00:00+00:00', 'referrer_id': 1}],
        'masc-admin-mock-visits': visits + [{**visits[0], 'id': 7, 'client_id': 2, 'client_name': 'Filleul Démo', 'client_phone': '+228 90 44 55 66', 'subscription_id': None, 'amount': '5000'}],
        'masc-admin-mock-invoices': invoices,
        'masc-admin-mock-reservations': reservations,
        'masc-admin-mock-subscriptions': [{'id': 1, 'client_id': 1, 'client_name': 'Client Démo', 'client_phone': phone, 'package_id': 1, 'package_name': 'Forfait test',
                                          'services': [{'id': 24, 'name': 'Soin test'}], 'sessions_total': 4, 'sold_on': _day(-60), 'starts_on': _day(-60), 'ends_on': _day(120),
                                          'amount': '20000', 'cancelled_on': None, 'note': None, 'created_at': _day(-60) + 'T09:00:00+00:00'}],
        'masc-admin-mock-referral-tiers': [{'id': 1, 'referrals_required': 1, 'kind': 'percent', 'value': 10, 'created_at': _day(-50) + 'T09:00:00+00:00'}],
    }
    data.update(orders_data(phone))
    return ("try{const d=%s;for(const k in d)localStorage.setItem(k,JSON.stringify(d[k]));"
            "sessionStorage.setItem('lemasculin-auth-token','demo-account-1')}catch(e){}") % json.dumps(data)
