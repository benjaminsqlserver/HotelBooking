import random
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from hotels.models import Booking, Hotel, Payment, RoomType

U = 'https://images.unsplash.com/photo-{}?w=1200&q=80&auto=format&fit=crop'
EXTERIORS = ['1566073771259-6a8506099945', '1551882547-ff40c63fe5fa', '1542314831-068cd1dbfeeb',
             '1520250497591-112f2f40a3f4', '1571896349842-33c89424de2d', '1584132967334-10e028bd69f7',
             '1445019980597-93fa8acb246c', '1455587734955-081b22074882', '1549294413-26f195200c16',
             '1517840901100-8179e982acb7', '1561501900-3701fa6a0864', '1596394516093-501ba68a0ba6',
             '1578683010236-d716f9a3f461']
ROOMS = ['1582719478250-c89cae4dc85b', '1611892440504-42a792e24d32', '1590490360182-c33d57733427',
         '1631049307264-da0ec9d70304', '1618773928121-c32242e63f39', '1505693416388-ac5ce068fe85',
         '1564501049412-61c2a3083791']

# name, city, country, address, lat, lng, stars, rating, base price, amenities, blurb
HOTELS = [
    ('Maison Lumière', 'Paris', 'France', '12 Rue de Rivoli, 75004', 48.8556, 2.3601, 5, 9.4, 420,
     ['Spa', 'Restaurant', 'Free Wi-Fi', 'Concierge', 'Bar'], 'A restored 19th-century townhouse steps from the Seine, with Eiffel Tower views from the upper floors.'),
    ('Hôtel Petit Montmartre', 'Paris', 'France', '8 Rue Lepic, 75018', 48.8848, 2.3336, 3, 8.6, 160,
     ['Free Wi-Fi', 'Breakfast included', 'Air conditioning'], 'A cosy boutique hotel on a cobbled street below Sacré-Cœur.'),
    ('The Kensington Arches', 'London', 'United Kingdom', '41 Queen\'s Gate, SW7', 51.4975, -0.1797, 4, 8.9, 290,
     ['Gym', 'Restaurant', 'Free Wi-Fi', 'Bar', 'Room service'], 'Georgian elegance next to the museums of South Kensington and Hyde Park.'),
    ('Southbank Loft Hotel', 'London', 'United Kingdom', '5 Belvedere Rd, SE1', 51.5033, -0.1160, 4, 8.7, 240,
     ['Rooftop bar', 'Free Wi-Fi', 'Gym'], 'Industrial-chic lofts on the river, a short walk to the London Eye and the West End.'),
    ('Hudson & Fifth', 'New York', 'United States', '220 W 44th St, NY 10036', 40.7577, -73.9877, 4, 8.8, 340,
     ['Gym', 'Restaurant', 'Free Wi-Fi', 'Business centre'], 'Midtown energy with soundproofed rooms, two blocks from Times Square.'),
    ('Brooklyn Bridge Inn', 'New York', 'United States', '60 Furman St, Brooklyn 11201', 40.7003, -73.9967, 3, 8.5, 210,
     ['Free Wi-Fi', 'Pet friendly', 'Bar'], 'Waterfront views of the Manhattan skyline from DUMBO.'),
    ('Sakura Garden Hotel', 'Tokyo', 'Japan', '2-3-1 Asakusa, Taito-ku', 35.7148, 139.7967, 4, 9.1, 230,
     ['Onsen', 'Restaurant', 'Free Wi-Fi', 'Garden'], 'Modern rooms with a traditional onsen, beside Senso-ji temple.'),
    ('Shibuya Sky Suites', 'Tokyo', 'Japan', '1-12-5 Jinnan, Shibuya-ku', 35.6620, 139.7000, 5, 9.3, 450,
     ['Pool', 'Spa', 'Restaurant', 'Free Wi-Fi', 'Bar'], 'High-rise luxury overlooking the famous Shibuya Crossing.'),
    ('Casa Gaudí Rooms', 'Barcelona', 'Spain', 'Carrer de Mallorca 401', 41.4036, 2.1744, 3, 8.4, 140,
     ['Free Wi-Fi', 'Rooftop terrace', 'Air conditioning'], 'Bright, modernista rooms facing the Sagrada Família.'),
    ('Barceloneta Beach Resort', 'Barcelona', 'Spain', 'Passeig Marítim 30', 41.3809, 2.1925, 5, 9.0, 380,
     ['Pool', 'Beach access', 'Spa', 'Restaurant', 'Free Wi-Fi'], 'Beachfront resort with an infinity pool over the Mediterranean.'),
    ('Villa Trastevere', 'Rome', 'Italy', 'Via della Lungaretta 85', 41.8890, 12.4700, 4, 9.2, 260,
     ['Breakfast included', 'Free Wi-Fi', 'Courtyard'], 'An ivy-covered villa in Rome\'s most charming neighbourhood.'),
    ('Palm Crescent Resort', 'Dubai', 'United Arab Emirates', 'Crescent Rd, The Palm Jumeirah', 25.1304, 55.1171, 5, 9.5, 520,
     ['Pool', 'Beach access', 'Spa', 'Kids club', 'Restaurant'], 'Five-star beach resort with private cabanas and Arabian Gulf views.'),
    ('Table Bay Lodge', 'Cape Town', 'South Africa', 'Beach Rd, Mouille Point', -33.9017, 18.4090, 4, 9.0, 190,
     ['Pool', 'Free Wi-Fi', 'Restaurant', 'Ocean view'], 'Ocean-front lodge with Table Mountain views and sunset decks.'),
    ('Lekki Palms Hotel', 'Lagos', 'Nigeria', 'Admiralty Way, Lekki Phase 1', 6.4474, 3.4723, 4, 8.6, 170,
     ['Pool', 'Gym', 'Free Wi-Fi', 'Airport shuttle'], 'Contemporary comfort in Lekki, close to beaches and Victoria Island.'),
    ('Harbourview Sydney', 'Sydney', 'Australia', '7 Hickson Rd, The Rocks', -33.8568, 151.2093, 5, 9.3, 410,
     ['Pool', 'Spa', 'Restaurant', 'Bar', 'Free Wi-Fi'], 'Front-row views of the Opera House and Harbour Bridge.'),
]

ROOM_TEMPLATES = [
    ('Standard Double', 'Queen bed, rain shower, city view.', Decimal('1.0'), 2, 8),
    ('Deluxe King', 'King bed, seating area, premium toiletries.', Decimal('1.45'), 2, 5),
    ('Family Suite', 'Two bedrooms, sofa bed, kitchenette. Ideal for families.', Decimal('2.1'), 4, 3),
]

GUESTS = ['Amara Okafor', 'Liam Chen', 'Sofia Rossi', 'Noah Williams', 'Yuki Tanaka', 'Fatima Al-Sayed',
          'Lucas Martin', 'Chloe Dubois', 'Ethan Brown', 'Zara Ahmed', 'Mateo Garcia', 'Olivia Smith']


class Command(BaseCommand):
    help = 'Load demo hotels, rooms, users and booking history.'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Delete existing data first')

    @transaction.atomic
    def handle(self, *args, **opts):
        User = get_user_model()
        if opts['reset']:
            Payment.objects.all().delete()
            Booking.objects.all().delete()
            Hotel.objects.all().delete()
        if Hotel.objects.exists():
            self.stdout.write('Data already present (use --reset to reload).')
            return
        rng = random.Random(42)

        admin, _ = User.objects.get_or_create(username='admin', defaults={'email': 'admin@stayscape.test', 'first_name': 'Site', 'last_name': 'Admin'})
        admin.is_staff = admin.is_superuser = True
        admin.set_password('admin12345')
        admin.save()
        demo, _ = User.objects.get_or_create(username='demo', defaults={'email': 'demo@stayscape.test', 'first_name': 'Demo', 'last_name': 'Traveller'})
        demo.set_password('demo12345')
        demo.save()
        customers = [demo]
        for name in GUESTS:
            first, last = name.split(' ', 1)
            uname = first.lower() + last.lower().replace('-', '')
            u, _ = User.objects.get_or_create(username=uname, defaults={'email': f'{uname}@example.com', 'first_name': first, 'last_name': last})
            u.set_password('guest12345')
            u.save()
            customers.append(u)

        rooms = []
        for i, (name, city, country, addr, lat, lng, stars, rating, base, amen, blurb) in enumerate(HOTELS):
            from django.utils.text import slugify
            h = Hotel.objects.create(
                name=name, slug=slugify(name), city=city, country=country, address=addr, latitude=lat, longitude=lng,
                star_rating=stars, guest_rating=Decimal(str(rating)), amenities=amen,
                image_url=U.format(EXTERIORS[i % len(EXTERIORS)]),
                description=blurb + ' Our team is on hand 24/7 to help with tours, transfers and restaurant bookings.')
            for j, (rname, rdesc, mult, cap, count) in enumerate(ROOM_TEMPLATES):
                rooms.append(RoomType.objects.create(
                    hotel=h, name=rname, description=rdesc, price_per_night=(Decimal(base) * mult).quantize(Decimal('1')),
                    capacity=cap, total_rooms=count, image_url=U.format(ROOMS[(i + j) % len(ROOMS)])))

        today = date.today()
        n = 0
        for k in range(70):
            room = rng.choice(rooms)
            user = rng.choice(customers)
            created = today - timedelta(days=rng.randint(0, 180))
            check_in = created + timedelta(days=rng.randint(3, 60))
            nights = rng.randint(1, 6)
            check_out = check_in + timedelta(days=nights)
            if room.rooms_available(check_in, check_out) < 1:
                continue
            if check_out < today:
                status = Booking.Status.COMPLETED
            else:
                status = rng.choices([Booking.Status.CONFIRMED, Booking.Status.PENDING, Booking.Status.CANCELLED], [7, 1, 1])[0]
            n += 1
            b = Booking.objects.create(
                user=user, room_type=room, check_in=check_in, check_out=check_out, guests=rng.randint(1, room.capacity),
                guest_name=user.get_full_name(), guest_email=user.email, total_price=room.price_per_night * nights,
                status=status, reference=f'SS-D{n:05d}')
            ts = datetime.combine(created, datetime.min.time(), tzinfo=timezone.utc) + timedelta(hours=rng.randint(8, 20))
            Booking.objects.filter(pk=b.pk).update(created_at=ts)
            if status != Booking.Status.PENDING:
                p = Payment.objects.create(
                    booking=b, amount=b.total_price, provider='test', provider_ref=f'test_{b.reference}', card_last4='4242',
                    status=Payment.Status.REFUNDED if status == Booking.Status.CANCELLED else Payment.Status.SUCCEEDED)
                Payment.objects.filter(pk=p.pk).update(created_at=ts)
        # Guests currently staying, so occupancy reflects a live hotel.
        for room in rng.sample(rooms, 30):
            user = rng.choice(customers)
            check_in = today - timedelta(days=rng.randint(0, 3))
            check_out = today + timedelta(days=rng.randint(1, 4))
            qty = min(room.rooms_available(check_in, check_out), rng.randint(1, 3))
            if qty < 1:
                continue
            n += 1
            nights = (check_out - check_in).days
            b = Booking.objects.create(
                user=user, room_type=room, check_in=check_in, check_out=check_out, guests=min(room.capacity * qty, 2 * qty),
                rooms=qty, guest_name=user.get_full_name(), guest_email=user.email,
                total_price=room.price_per_night * nights * qty, status=Booking.Status.CONFIRMED, reference=f'SS-D{n:05d}')
            ts = datetime.combine(check_in - timedelta(days=rng.randint(5, 40)), datetime.min.time(), tzinfo=timezone.utc)
            Booking.objects.filter(pk=b.pk).update(created_at=ts)
            p = Payment.objects.create(booking=b, amount=b.total_price, provider='test', provider_ref=f'test_{b.reference}',
                                       card_last4='4242', status=Payment.Status.SUCCEEDED)
            Payment.objects.filter(pk=p.pk).update(created_at=ts)
        self.stdout.write(self.style.SUCCESS(
            f'Seeded {Hotel.objects.count()} hotels, {RoomType.objects.count()} room types, {n} bookings.\n'
            'Logins: admin / admin12345 (administrator), demo / demo12345 (traveller)'))
