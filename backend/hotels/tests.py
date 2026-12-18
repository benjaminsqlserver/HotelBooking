from datetime import date, timedelta
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import Booking, Hotel, Payment, RoomType

User = get_user_model()


@override_settings(STRIPE_SECRET_KEY='', ANTHROPIC_API_KEY='')
class ApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed', verbosity=0)
        cls.user = User.objects.create_user('alice', 'alice@example.com', 'password123')
        cls.room = RoomType.objects.filter(hotel__city='Paris').first()

    def login(self, user=None):
        self.client.force_authenticate(user or self.user)

    def dates(self, offset=200, nights=3):
        ci = date.today() + timedelta(days=offset)
        return ci.isoformat(), (ci + timedelta(days=nights)).isoformat()

    def book(self, **extra):
        ci, co = self.dates()
        data = {'room_type': self.room.id, 'check_in': ci, 'check_out': co, 'guests': 2, 'rooms': 1,
                'guest_name': 'Alice', 'guest_email': 'alice@example.com', **extra}
        return self.client.post('/api/bookings/', data, format='json')

    # catalogue
    def test_hotel_list_and_search(self):
        r = self.client.get('/api/hotels/')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data), Hotel.objects.count())
        r = self.client.get('/api/hotels/?q=tokyo')
        self.assertTrue(r.data and all(h['city'] == 'Tokyo' for h in r.data))
        self.assertIn('latitude', r.data[0])

    def test_hotel_detail_with_availability(self):
        ci, co = self.dates()
        r = self.client.get(f'/api/hotels/{self.room.hotel.slug}/?check_in={ci}&check_out={co}')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data['room_types']), 3)
        self.assertIsNotNone(r.data['room_types'][0]['rooms_available'])

    # auth
    def test_register_and_login(self):
        r = self.client.post('/api/auth/register/', {'username': 'bob', 'email': 'bob@example.com', 'password': 'secretpass1'})
        self.assertEqual(r.status_code, 201)
        r = self.client.post('/api/auth/login/', {'username': 'bob', 'password': 'secretpass1'})
        self.assertIn('access', r.data)

    # bookings
    def test_booking_requires_login(self):
        self.assertEqual(self.book().status_code, 401)

    def test_create_booking_prices_stay(self):
        self.login()
        r = self.book()
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(r.data['status'], 'pending')
        self.assertEqual(float(r.data['total_price']), float(self.room.price_per_night * 3))

    def test_booking_validation(self):
        self.login()
        past = (date.today() - timedelta(days=1)).isoformat()
        self.assertEqual(self.book(check_in=past).status_code, 400)
        self.assertEqual(self.book(guests=9).status_code, 400)

    def test_overbooking_blocked(self):
        self.login()
        self.assertEqual(self.book(rooms=self.room.total_rooms).status_code, 201)
        self.assertEqual(self.book().status_code, 400)

    # payments
    def test_test_card_success_confirms_booking(self):
        self.login()
        bid = self.book().data['id']
        r = self.client.post(f'/api/bookings/{bid}/pay/', {'card_number': '4242 4242 4242 4242', 'exp_month': 12,
                                                           'exp_year': date.today().year + 2, 'cvc': '123'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(Booking.objects.get(pk=bid).status, 'confirmed')
        self.assertEqual(Payment.objects.get(booking_id=bid).status, 'succeeded')

    def test_declined_card(self):
        self.login()
        bid = self.book().data['id']
        r = self.client.post(f'/api/bookings/{bid}/pay/', {'card_number': '4000000000000002', 'exp_month': 12,
                                                           'exp_year': date.today().year + 2, 'cvc': '123'}, format='json')
        self.assertEqual(r.data['payment_status'], 'failed')
        self.assertEqual(r.data['detail'], 'Your card was declined.')
        self.assertEqual(Booking.objects.get(pk=bid).status, 'pending')

    @override_settings(STRIPE_SECRET_KEY='sk_test_dummy')
    def test_stripe_mode_returns_checkout_url(self):
        self.login()
        bid = self.book().data['id']
        with mock.patch('hotels.payments.create_checkout_session', return_value='https://checkout.stripe.com/c/pay/x'):
            r = self.client.post(f'/api/bookings/{bid}/pay/', {}, format='json')
        self.assertEqual(r.data['checkout_url'], 'https://checkout.stripe.com/c/pay/x')

    def test_cancel_refunds(self):
        self.login()
        bid = self.book().data['id']
        self.client.post(f'/api/bookings/{bid}/pay/', {'card_number': '4242424242424242', 'exp_month': 1,
                                                       'exp_year': date.today().year + 3, 'cvc': '123'}, format='json')
        r = self.client.post(f'/api/bookings/{bid}/cancel/')
        self.assertEqual(r.data['status'], 'cancelled')
        self.assertEqual(Payment.objects.get(booking_id=bid).status, 'refunded')

    def test_users_only_see_own_bookings(self):
        self.login()
        self.book()
        other = User.objects.get(username='demo')
        self.client.force_authenticate(other)
        refs = [b['guest_email'] for b in self.client.get('/api/bookings/').data]
        self.assertNotIn('alice@example.com', refs)

    # planner
    def test_trip_planner_builtin(self):
        r = self.client.post('/api/planner/', {'messages': [{'role': 'user', 'content': '4 days in Rome under $300'}]}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertIn('Rome', r.data['reply'])
        self.assertEqual(r.data['hotels'][0]['city'], 'Rome')
        self.assertNotIn('[[hotel:', r.data['reply'])

    def test_trip_planner_requires_message(self):
        self.assertEqual(self.client.post('/api/planner/', {'messages': []}, format='json').status_code, 400)

    # admin
    def test_admin_endpoints_require_staff(self):
        self.login()
        self.assertEqual(self.client.get('/api/admin/stats/').status_code, 403)

    def test_admin_stats_and_status_change(self):
        self.login(User.objects.get(username='admin'))
        r = self.client.get('/api/admin/stats/')
        self.assertEqual(r.status_code, 200)
        self.assertGreater(r.data['total_bookings'], 0)
        self.assertTrue(r.data['revenue_by_month'])
        b = Booking.objects.filter(status='pending').first()
        r = self.client.patch(f'/api/admin/bookings/{b.id}/', {'status': 'confirmed'}, format='json')
        self.assertEqual(r.data['status'], 'confirmed')

    def test_admin_create_hotel(self):
        self.login(User.objects.get(username='admin'))
        r = self.client.post('/api/admin/hotels/', {'name': 'Test Inn', 'slug': 'test-inn', 'city': 'Oslo', 'country': 'Norway',
                                                    'address': '1 Main St', 'description': 'x', 'latitude': 59.9, 'longitude': 10.7,
                                                    'star_rating': 3, 'amenities': ['Wi-Fi']}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
